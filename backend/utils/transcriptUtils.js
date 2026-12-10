/**
 * Utilities for video transcript segments ({ id, start, end, startTime, endTime, text }),
 * MM:SS formatting, WebVTT generation, and SRT/VTT parsing.
 */

function formatMmSs(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatVttTimestamp(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const whole = Math.floor(safe);
  const ms = Math.round((safe - whole) * 1000);
  const hours = Math.floor(whole / 3600);
  const mins = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function parseTimestampToSeconds(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  const clean = String(raw || '').trim().replace(/^\[|\]$/g, '').replace(',', '.');
  if (!clean) return null;

  // Match HH:MM:SS(.mmm) or MM:SS(.mmm)
  const parts = clean.split(':');
  if (parts.length === 2) {
    const m = Number(parts[0]);
    const s = Number(parts[1]);
    if (Number.isFinite(m) && Number.isFinite(s) && m >= 0 && s >= 0) {
      return Math.round((m * 60 + s) * 1000) / 1000;
    }
  } else if (parts.length === 3) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    const s = Number(parts[2]);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s) && h >= 0 && m >= 0 && s >= 0) {
      return Math.round((h * 3600 + m * 60 + s) * 1000) / 1000;
    }
  } else if (/^\d+(\.\d+)?$/.test(clean)) {
    const num = Number(clean);
    if (Number.isFinite(num) && num >= 0) return num;
  }

  return null;
}

/**
 * Validate and normalize an array of cues into sorted canonical segments:
 * [{ id, start, end, startTime, endTime, text }].
 * Throws an Error with statusCode 400 when validationStrict=true and an entry is invalid.
 */
function normalizeTranscriptCues(input, { validationStrict = false } = {}) {
  if (!Array.isArray(input)) {
    if (validationStrict) {
      const err = new Error('Transcript payload must be an array of { start, text } cues.');
      err.statusCode = 400;
      throw err;
    }
    return [];
  }

  const normalized = [];
  for (let i = 0; i < input.length; i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') {
      if (validationStrict) {
        const err = new Error(`Cue at index ${i} must be an object with start and text.`);
        err.statusCode = 400;
        throw err;
      }
      continue;
    }

    const rawStart =
      item.start !== undefined
        ? item.start
        : item.startTime !== undefined
        ? item.startTime
        : item.seconds !== undefined
        ? item.seconds
        : item.time;
    const startNum = typeof rawStart === 'number' ? rawStart : parseTimestampToSeconds(rawStart);

    const rawEnd = item.end !== undefined ? item.end : item.endTime;
    const endNum =
      rawEnd !== undefined && rawEnd !== null && rawEnd !== ''
        ? typeof rawEnd === 'number'
          ? rawEnd
          : parseTimestampToSeconds(rawEnd)
        : null;

    const text = typeof item.text === 'string' ? item.text.trim() : '';

    if (startNum === null || !Number.isFinite(startNum) || startNum < 0) {
      if (validationStrict) {
        const err = new Error(`Cue at index ${i} has an invalid start time (must be a non-negative number in seconds).`);
        err.statusCode = 400;
        throw err;
      }
      continue;
    }

    if (!text) {
      if (validationStrict) {
        const err = new Error(`Cue at index ${i} must have non-empty text.`);
        err.statusCode = 400;
        throw err;
      }
      continue;
    }

    const cleanStart = Math.round(startNum * 1000) / 1000;
    const cleanEnd =
      endNum !== null && Number.isFinite(endNum) && endNum > cleanStart
        ? Math.round(endNum * 1000) / 1000
        : null;

    normalized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : '',
      start: cleanStart,
      end: cleanEnd,
      text,
    });
  }

  normalized.sort((a, b) => a.start - b.start);

  // Assign deterministic IDs and infer sensible endTime from next cue start when omitted
  return normalized.map((cue, idx) => {
    const nextStart = idx + 1 < normalized.length ? normalized[idx + 1].start : null;
    const inferredEnd =
      cue.end !== null
        ? cue.end
        : nextStart !== null && nextStart > cue.start
        ? Math.round(nextStart * 1000) / 1000
        : Math.round((cue.start + 5) * 1000) / 1000;
    return {
      id: cue.id || `segment_${idx + 1}`,
      start: cue.start,
      end: inferredEnd,
      startTime: cue.start,
      endTime: inferredEnd,
      text: cue.text,
    };
  });
}

/**
 * Keep legacy activity.transcripts field ({ time, seconds, text }) synced with canonical cues.
 */
function toLegacyTranscripts(cues) {
  return (cues || []).map((cue) => ({
    time: formatMmSs(cue.start),
    seconds: cue.start,
    text: cue.text,
  }));
}

/**
 * Extract canonical sorted cues from an Activity document, falling back to legacy transcripts.
 */
function extractCuesFromActivity(activity) {
  if (!activity) return [];
  if (Array.isArray(activity.transcript) && activity.transcript.length > 0) {
    return normalizeTranscriptCues(activity.transcript);
  }
  if (Array.isArray(activity.transcripts) && activity.transcripts.length > 0) {
    return normalizeTranscriptCues(activity.transcripts);
  }
  return [];
}

/**
 * Convert sorted cues to WebVTT string. A cue ends at the next cue's start (or +5s for the final cue).
 */
function cuesToWebVtt(cues, finalCueDuration = 5) {
  const sorted = normalizeTranscriptCues(cues);
  const lines = ['WEBVTT', ''];

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const nextStart = i + 1 < sorted.length ? sorted[i + 1].start : current.start + finalCueDuration;
    const end = nextStart > current.start ? nextStart : current.start + finalCueDuration;

    lines.push(`${i + 1}`);
    lines.push(`${formatVttTimestamp(current.start)} --> ${formatVttTimestamp(end)}`);
    lines.push(current.text);
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Parse .vtt or .srt subtitle text (or plain timestamped lines) into sorted [{ start, text }].
 */
function parseSubtitleContent(rawContent) {
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    return [];
  }

  // Remove UTF-8 BOM and normalize line endings
  const clean = rawContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = clean.split(/\n{2,}/);
  const cues = [];

  for (const rawBlock of blocks) {
    const lines = rawBlock
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);

    if (lines.length === 0) continue;

    // Skip WebVTT header/metadata blocks
    const first = lines[0].trim();
    if (
      first.startsWith('WEBVTT') ||
      first.startsWith('NOTE') ||
      first.startsWith('STYLE') ||
      first.startsWith('REGION')
    ) {
      continue;
    }

    // Find timestamp range line: `00:00:20,000 --> 00:00:24,000` or `00:20.000 --> 00:25.000`
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx !== -1) {
      const timeLine = lines[timeLineIdx];
      const [rawStartSide = '', rawEndSide = ''] = timeLine.split('-->');
      const startToken = rawStartSide.trim().split(/\s+/)[0];
      const endToken = rawEndSide.trim().split(/\s+/)[0];
      const startSec = parseTimestampToSeconds(startToken);
      const endSec = parseTimestampToSeconds(endToken);
      const cueText = lines
        .slice(timeLineIdx + 1)
        .join(' ')
        .replace(/<[^>]+>/g, '') // Strip inline VTT/SRT styling tags
        .replace(/\s+/g, ' ')
        .trim();

      if (startSec !== null && cueText) {
        cues.push({
          start: startSec,
          ...(endSec !== null && endSec > startSec ? { end: endSec } : {}),
          text: cueText,
        });
      }
      continue;
    }

    // Fallback for plain timestamped text lines like `[00:20] Intro text` or `00:20 Intro text`
    for (const line of lines) {
      const m = line.trim().match(/^\[?((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d+)?)\]?\s*[-:]?\s*(.+)$/);
      if (m) {
        const startSec = parseTimestampToSeconds(m[1]);
        const cueText = m[2].trim();
        if (startSec !== null && cueText) {
          cues.push({ start: startSec, text: cueText });
        }
      }
    }
  }

  return normalizeTranscriptCues(cues);
}

module.exports = {
  formatMmSs,
  formatVttTimestamp,
  parseTimestampToSeconds,
  normalizeTranscriptCues,
  toLegacyTranscripts,
  extractCuesFromActivity,
  cuesToWebVtt,
  parseSubtitleContent,
};
