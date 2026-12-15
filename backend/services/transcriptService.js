const path = require('path');
const axios = require('axios');
const dotenv = require('dotenv');
const { normalizeTranscriptCues, toLegacyTranscripts } = require('../utils/transcriptUtils');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const GROQ_API_BASE = (process.env.GROQ_API_BASE || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const STT_MODEL = process.env.STT_MODEL || 'whisper-large-v3-turbo';
const MAX_STT_BYTES = 24 * 1024 * 1024; // 24 MB safe limit for Whisper multipart API

function extractYouTubeId(url) {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = String(url).match(regExp);
  return match ? match[1] : null;
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * If videoUrl is a Cloudinary video URL, build a lightweight MP3 audio rendition URL
 * so large HD MP4 videos convert cleanly to < 24 MB audio for fast speech-to-text.
 */
function buildCloudinaryAudioUrl(videoUrl) {
  if (!videoUrl || typeof videoUrl !== 'string') return null;
  try {
    const u = new URL(videoUrl);
    if (!u.hostname.toLowerCase().includes('cloudinary.com')) return null;
    if (!u.pathname.includes('/video/upload/')) return null;
    const [prefix, rest] = u.pathname.split('/video/upload/');
    const audioPath = `${prefix}/video/upload/f_mp3,br_32k/${rest}`.replace(/\.(mp4|mov|webm|mkv|avi)$/i, '.mp3');
    u.pathname = audioPath;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Extract timestamped captions from a YouTube video page when captions are exposed.
 */
async function extractYouTubeCaptions(youtubeId) {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}&hl=en`;
  const resp = await fetch(watchUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!resp.ok) {
    const err = new Error(`Unable to fetch YouTube metadata (HTTP ${resp.status}).`);
    err.statusCode = 422;
    throw err;
  }

  const html = await resp.text();
  const match = html.match(/"captionTracks"\s*:\s*(\[[\s\S]*?\])\s*,\s*"audioTracks"/) ||
    html.match(/"captionTracks"\s*:\s*(\[[\s\S]*?\])\s*[},]/);

  if (!match) {
    const err = new Error(
      'This YouTube video does not expose captions for automatic extraction. Upload an MP4/audio file or import a .VTT / .SRT file instead.'
    );
    err.statusCode = 422;
    throw err;
  }

  let tracks = [];
  try {
    tracks = JSON.parse(match[1]);
  } catch {
    const err = new Error('Could not parse YouTube caption track metadata.');
    err.statusCode = 422;
    throw err;
  }

  if (!Array.isArray(tracks) || tracks.length === 0) {
    const err = new Error('No caption tracks found on this YouTube video.');
    err.statusCode = 422;
    throw err;
  }

  const preferredTrack =
    tracks.find((t) => String(t.languageCode || '').toLowerCase() === 'en' && t.kind !== 'asr') ||
    tracks.find((t) => String(t.languageCode || '').toLowerCase().startsWith('en')) ||
    tracks[0];

  if (!preferredTrack || !preferredTrack.baseUrl) {
    const err = new Error('No downloadable caption track URL found for this YouTube video.');
    err.statusCode = 422;
    throw err;
  }

  const timedUrl = new URL(preferredTrack.baseUrl);
  timedUrl.searchParams.set('fmt', 'json3');

  const capResp = await fetch(timedUrl.toString());
  if (!capResp.ok) {
    const err = new Error(`Failed to download YouTube caption track (HTTP ${capResp.status}).`);
    err.statusCode = 422;
    throw err;
  }

  const capText = await capResp.text();
  const rawSegments = [];

  if (capText.trim().startsWith('{')) {
    const parsed = JSON.parse(capText);
    const events = Array.isArray(parsed.events) ? parsed.events : [];
    for (const ev of events) {
      if (!Array.isArray(ev.segs)) continue;
      const joined = ev.segs.map((s) => s.utf8 || '').join('');
      const clean = decodeXmlEntities(joined);
      if (!clean) continue;
      const startSec = Number(ev.tStartMs || 0) / 1000;
      const durSec = Number(ev.dDurationMs || 4000) / 1000;
      rawSegments.push({
        start: startSec,
        end: startSec + Math.max(1, durSec),
        text: clean,
      });
    }
  } else {
    // XML fallback <text start="0.5" dur="4.2">...</text>
    const regex = /<text\s+[^>]*start="([^"]+)"(?:[^>]*dur="([^"]+)")?[^>]*>([\s\S]*?)<\/text>/g;
    let m;
    while ((m = regex.exec(capText)) !== null) {
      const startSec = Number(m[1] || 0);
      const durSec = Number(m[2] || 4);
      const clean = decodeXmlEntities(m[3]);
      if (clean) {
        rawSegments.push({
          start: startSec,
          end: startSec + Math.max(1, durSec),
          text: clean,
        });
      }
    }
  }

  if (rawSegments.length === 0) {
    const err = new Error('Caption track was empty for this YouTube video.');
    err.statusCode = 422;
    throw err;
  }

  return normalizeTranscriptCues(rawSegments);
}

/**
 * Parse Groq Speech-to-Text (Whisper) JSON response into normalized timestamped segments.
 */
function parseGroqTranscriptionResponse(data) {
  let segments = [];

  if (Array.isArray(data.segments) && data.segments.length > 0) {
    segments = data.segments
      .filter((s) => typeof s.text === 'string' && s.text.trim())
      .map((s) => ({
        start: Number(s.start || 0),
        end: Number(s.end || Number(s.start || 0) + 4),
        text: s.text.trim(),
      }));
  } else if (typeof data.text === 'string' && data.text.trim()) {
    const totalDur = Number(data.duration || 10);
    segments = [{ start: 0, end: totalDur, text: data.text.trim() }];
  }

  if (segments.length === 0) {
    const err = new Error('No spoken speech was detected in the audio track.');
    err.statusCode = 422;
    throw err;
  }

  return normalizeTranscriptCues(segments);
}

/**
 * Fast path: Ask Groq Speech-to-Text (Whisper) to fetch the lightweight audio URL directly,
 * avoiding slow download -> re-upload through the Node backend (~3s instead of ~60s+).
 */
async function transcribeAudioUrlWithGroq(mediaUrl) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'Speech-to-Text service is not configured on the backend (missing GROQ_API_KEY).'
    );
    err.statusCode = 500;
    throw err;
  }

  const form = new FormData();
  form.append('url', mediaUrl);
  form.append('model', STT_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');

  const response = await fetch(`${GROQ_API_BASE}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const err = new Error(`Speech-to-Text URL API failed (${response.status}): ${errText.slice(0, 220)}`);
    err.statusCode = response.status >= 400 && response.status < 500 ? response.status : 502;
    throw err;
  }

  const data = await response.json();
  return parseGroqTranscriptionResponse(data);
}

/**
 * Call Groq Speech-to-Text (Whisper) with an audio/video Buffer to generate timestamped segments.
 */
async function transcribeAudioBufferWithGroq(buffer, filename = 'lesson-audio.mp3', mimeType = 'audio/mpeg') {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'Speech-to-Text service is not configured on the backend (missing GROQ_API_KEY).'
    );
    err.statusCode = 500;
    throw err;
  }

  if (!buffer || buffer.length === 0) {
    const err = new Error('Uploaded audio/video file is empty.');
    err.statusCode = 400;
    throw err;
  }

  if (buffer.length > MAX_STT_BYTES) {
    const mb = (buffer.length / (1024 * 1024)).toFixed(1);
    const err = new Error(
      `Media payload (${mb} MB) exceeds the 24 MB Speech-to-Text limit. Please upload a shorter/compressed video or import a .VTT/.SRT file.`
    );
    err.statusCode = 413;
    throw err;
  }

  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType || 'audio/mpeg' });
  form.append('file', blob, filename);
  form.append('model', STT_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');

  const response = await fetch(`${GROQ_API_BASE}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    const err = new Error(`Speech-to-Text API failed (${response.status}): ${errText.slice(0, 220)}`);
    err.statusCode = response.status >= 400 && response.status < 500 ? response.status : 502;
    throw err;
  }

  const data = await response.json();
  return parseGroqTranscriptionResponse(data);
}

/**
 * Transcribe remote video/audio URL:
 * 1. Fast path: pass lightweight Cloudinary MP3 URL directly to Groq Whisper (~3s).
 * 2. Fallback: download via HTTP/1.1 axios (up to 24 MB) and upload buffer to Groq.
 */
async function transcribeRemoteVideoUrl(videoUrl) {
  const candidates = [];
  const audioUrl = buildCloudinaryAudioUrl(videoUrl);
  if (audioUrl) {
    // Try ultra-fast Groq direct URL fetch first
    try {
      return await transcribeAudioUrlWithGroq(audioUrl);
    } catch (directUrlErr) {
      console.warn('[transcriptService] Direct URL STT fallback to buffer:', directUrlErr.message);
    }
    candidates.push({ url: audioUrl, filename: 'lesson-audio.mp3', mimeType: 'audio/mpeg' });
  } else {
    try {
      return await transcribeAudioUrlWithGroq(videoUrl);
    } catch {
      // Fall back to buffer fetch
    }
  }
  candidates.push({
    url: videoUrl,
    filename: path.basename(String(videoUrl).split('?')[0]) || 'lesson-video.mp4',
    mimeType: 'video/mp4',
  });

  let lastErr = null;
  for (const candidate of candidates) {
    let buffer;
    let mimeType = candidate.mimeType;

    try {
      const resp = await axios.get(candidate.url, {
        responseType: 'arraybuffer',
        timeout: 180000,
        maxContentLength: MAX_STT_BYTES,
        maxBodyLength: MAX_STT_BYTES,
        validateStatus: (status) => status >= 200 && status < 300,
      });

      const contentLength = Number(resp.headers?.['content-length'] || resp.data?.byteLength || 0);
      if (contentLength > MAX_STT_BYTES) {
        lastErr = new Error(
          `Media file (${(contentLength / (1024 * 1024)).toFixed(1)} MB) exceeds the 24 MB Speech-to-Text limit.`
        );
        lastErr.statusCode = 413;
        continue;
      }

      buffer = Buffer.from(resp.data);
      mimeType = resp.headers?.['content-type'] || candidate.mimeType;
    } catch (err) {
      if (err?.code === 'ERR_FR_MAX_BODY_LENGTH_EXCEEDED' || String(err?.message || '').includes('maxContentLength')) {
        lastErr = new Error('Media file exceeds the 24 MB Speech-to-Text limit.');
        lastErr.statusCode = 413;
      } else {
        lastErr = err;
      }
      continue;
    }

    // Once audio/media is downloaded, transcribe it directly without falling back to a huge raw MP4
    return await transcribeAudioBufferWithGroq(buffer, candidate.filename, mimeType);
  }

  throw lastErr || new Error('Failed to download video media for transcription.');
}

/**
 * Generate timestamped transcript segments from either a YouTube URL or direct/Cloudinary video URL.
 */
async function generateTranscriptFromVideoSource({ videoUrl, videoType } = {}) {
  const cleanUrl = String(videoUrl || '').trim();
  if (!cleanUrl) {
    const err = new Error('Please add a video URL or upload a video file before generating a transcript.');
    err.statusCode = 400;
    throw err;
  }

  const ytId = extractYouTubeId(cleanUrl);
  if (ytId || videoType === 'youtube') {
    if (!ytId) {
      const err = new Error('Invalid YouTube URL.');
      err.statusCode = 400;
      throw err;
    }
    return await extractYouTubeCaptions(ytId);
  }

  return await transcribeRemoteVideoUrl(cleanUrl);
}

/**
 * Complete Firestore workflow for an Activity document:
 * pending/processing -> STT extraction -> saved transcript + completed (or failed status).
 */
async function generateAndSaveTranscriptForActivity(activity, { videoUrl, videoType } = {}) {
  if (!activity) {
    const err = new Error('Activity not found');
    err.statusCode = 404;
    throw err;
  }

  const targetUrl = videoUrl || activity.videoUrl;
  const targetType = videoType || activity.videoType || 'youtube';

  activity.transcriptStatus = 'processing';
  activity.transcriptError = '';
  activity.transcriptUpdatedAt = new Date().toISOString();
  await activity.save();

  try {
    const segments = await generateTranscriptFromVideoSource({
      videoUrl: targetUrl,
      videoType: targetType,
    });

    activity.transcript = segments;
    activity.transcripts = toLegacyTranscripts(segments);
    activity.transcriptStatus = 'completed';
    activity.transcriptError = '';
    activity.transcriptUpdatedAt = new Date().toISOString();
    activity.updatedAt = new Date().toISOString();
    await activity.save();

    return {
      transcript: segments,
      transcriptStatus: 'completed',
      transcriptUpdatedAt: activity.transcriptUpdatedAt,
    };
  } catch (err) {
    activity.transcriptStatus = 'failed';
    activity.transcriptError = err.message || 'Automatic transcript generation failed.';
    activity.transcriptUpdatedAt = new Date().toISOString();
    activity.updatedAt = new Date().toISOString();
    await activity.save();
    throw err;
  }
}

module.exports = {
  extractYouTubeId,
  transcribeAudioBufferWithGroq,
  generateTranscriptFromVideoSource,
  generateAndSaveTranscriptForActivity,
};
