import axios from 'axios';

export interface TranscriptCue {
  start: number;
  text: string;
}

export function getTranscriptApiBase(): string {
  const envBase = import.meta.env.VITE_API_BASE_URL;
  if (envBase) return String(envBase).replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location.port === '3000') {
    return '/api';
  }
  return 'http://localhost:5000/api';
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ingage_token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function formatCueTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseTimeToSeconds(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  const clean = String(raw || '').trim().replace(/^\[|\]$/g, '').replace(',', '.');
  if (!clean) return null;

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
 * Binary search for the last cue whose start <= currentTime.
 * Assumes `cues` is sorted ascending by `start`.
 */
export function findActiveCueIndex(cues: TranscriptCue[], currentTime: number): number {
  if (!Array.isArray(cues) || cues.length === 0) return -1;
  if (currentTime < cues[0].start) return -1;

  let low = 0;
  let high = cues.length - 1;
  let activeIdx = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (cues[mid].start <= currentTime) {
      activeIdx = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return activeIdx;
}

export function normalizeCuesClient(rawList: any[]): TranscriptCue[] {
  if (!Array.isArray(rawList)) return [];
  const parsed: TranscriptCue[] = [];

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rawStart = item.start ?? item.seconds ?? item.time;
    const startNum = typeof rawStart === 'number' ? rawStart : parseTimeToSeconds(rawStart);
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (startNum !== null && Number.isFinite(startNum) && startNum >= 0 && text) {
      parsed.push({ start: Math.round(startNum * 1000) / 1000, text });
    }
  }

  return parsed.sort((a, b) => a.start - b.start);
}

/**
 * Client-side fallback parser for .vtt / .srt / timestamped lines when previewing
 * or drafting a brand-new activity before an activity ID exists on the server.
 */
export function parseSubtitleTextClient(rawContent: string): TranscriptCue[] {
  if (!rawContent || !rawContent.trim()) return [];
  const clean = rawContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = clean.split(/\n{2,}/);
  const cues: TranscriptCue[] = [];

  for (const rawBlock of blocks) {
    const lines = rawBlock
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (lines.length === 0) continue;

    const first = lines[0].trim();
    if (
      first.startsWith('WEBVTT') ||
      first.startsWith('NOTE') ||
      first.startsWith('STYLE') ||
      first.startsWith('REGION')
    ) {
      continue;
    }

    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx !== -1) {
      const startToken = lines[timeIdx].split('-->')[0].trim().split(/\s+/)[0];
      const startSec = parseTimeToSeconds(startToken);
      const cueText = lines
        .slice(timeIdx + 1)
        .join(' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (startSec !== null && cueText) {
        cues.push({ start: startSec, text: cueText });
      }
      continue;
    }

    for (const line of lines) {
      const m = line.trim().match(/^\[?((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d+)?)\]?\s*[-:]?\s*(.+)$/);
      if (m) {
        const startSec = parseTimeToSeconds(m[1]);
        const cueText = m[2].trim();
        if (startSec !== null && cueText) {
          cues.push({ start: startSec, text: cueText });
        }
      }
    }
  }

  return cues.sort((a, b) => a.start - b.start);
}

export function getVideoCaptionsVttUrl(videoId: string): string {
  return `${getTranscriptApiBase()}/videos/${encodeURIComponent(videoId)}/captions.vtt`;
}

export async function fetchVideoTranscript(videoId: string, signal?: AbortSignal): Promise<TranscriptCue[]> {
  const res = await axios.get(`${getTranscriptApiBase()}/videos/${encodeURIComponent(videoId)}/transcript`, {
    signal,
    withCredentials: true,
    headers: getAuthHeaders(),
  });
  const payload = res.data;
  const raw = Array.isArray(payload) ? payload : payload?.transcript || payload?.cues || [];
  return normalizeCuesClient(raw);
}

export async function saveVideoTranscript(videoId: string, cues: TranscriptCue[]): Promise<TranscriptCue[]> {
  const sorted = normalizeCuesClient(cues);
  const res = await axios.put(
    `${getTranscriptApiBase()}/videos/${encodeURIComponent(videoId)}/transcript`,
    { transcript: sorted },
    {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    }
  );
  const payload = res.data;
  const saved = Array.isArray(payload) ? payload : payload?.transcript || payload?.cues || sorted;
  return normalizeCuesClient(saved);
}

export async function importVideoTranscriptFile(videoId: string, file: File): Promise<TranscriptCue[]> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await axios.post(
    `${getTranscriptApiBase()}/videos/${encodeURIComponent(videoId)}/transcript/import`,
    formData,
    {
      withCredentials: true,
      headers: {
        ...getAuthHeaders(),
      },
    }
  );
  const payload = res.data;
  const saved = Array.isArray(payload) ? payload : payload?.transcript || payload?.cues || [];
  return normalizeCuesClient(saved);
}
