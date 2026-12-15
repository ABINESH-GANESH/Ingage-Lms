import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  TranscriptCue,
  TranscriptStatus,
  formatCueTime,
  generateVideoTranscript,
  importVideoTranscriptFile,
  normalizeCuesClient,
  parseSubtitleTextClient,
  saveVideoTranscript,
} from '../../api/videoTranscriptApi';

interface AdminTranscriptEditorProps {
  videoId?: string | null;
  videoUrl?: string;
  videoType?: string;
  cues: TranscriptCue[];
  transcriptStatus?: TranscriptStatus;
  transcriptError?: string;
  onChange: (cues: TranscriptCue[]) => void;
  onStatusChange?: (status: TranscriptStatus, errorMsg?: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const STATUS_BADGE_MAP: Record<
  TranscriptStatus,
  { label: string; badgeClass: string; Icon: React.ElementType }
> = {
  pending: {
    label: 'Pending',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Clock,
  },
  processing: {
    label: 'Processing...',
    badgeClass: 'bg-blue-50 text-[#143B7D] border-blue-200',
    Icon: Loader2,
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-lime-50 text-[#5B7A00] border-lime-200',
    Icon: CheckCircle2,
  },
  failed: {
    label: 'Failed',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: AlertCircle,
  },
};

export const AdminTranscriptEditor: React.FC<AdminTranscriptEditorProps> = ({
  videoId,
  videoUrl,
  videoType,
  cues,
  transcriptStatus,
  transcriptError,
  onChange,
  onStatusChange,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewSearch, setPreviewSearch] = useState('');
  const [localStatus, setLocalStatus] = useState<TranscriptStatus>(
    transcriptStatus || (cues.length > 0 ? 'completed' : 'pending')
  );
  const [localError, setLocalError] = useState<string>(transcriptError || '');

  useEffect(() => {
    if (transcriptStatus) {
      setLocalStatus(transcriptStatus);
    } else if (cues.length > 0) {
      setLocalStatus('completed');
    } else {
      setLocalStatus('pending');
    }
  }, [transcriptStatus, cues.length]);

  useEffect(() => {
    setLocalError(transcriptError || '');
  }, [transcriptError]);

  const effectiveStatus: TranscriptStatus = generating ? 'processing' : localStatus;
  const statusMeta = STATUS_BADGE_MAP[effectiveStatus] || STATUS_BADGE_MAP.pending;
  const StatusIcon = statusMeta.Icon;

  const handleAddCue = () => {
    const lastEnd =
      cues.length > 0
        ? Math.max(...cues.map((c) => Number(c.end ?? c.endTime ?? Number(c.start || 0) + 5)))
        : 0;
    const nextStart = cues.length > 0 ? Math.max(0, Math.round(lastEnd)) : 0;
    const nextEnd = nextStart + 5;
    onChange([
      ...cues,
      {
        id: `segment_${cues.length + 1}`,
        start: nextStart,
        end: nextEnd,
        startTime: nextStart,
        endTime: nextEnd,
        text: '',
      },
    ]);
  };

  const handleUpdateCue = (idx: number, patch: Partial<TranscriptCue>) => {
    const next = cues.map((item, i) => {
      if (i !== idx) return item;
      const merged = { ...item, ...patch };
      if (patch.start !== undefined) {
        merged.startTime = patch.start;
      }
      if (patch.end !== undefined) {
        merged.endTime = patch.end;
      }
      return merged;
    });
    onChange(next);
  };

  const handleDeleteCue = (idx: number) => {
    onChange(cues.filter((_, i) => i !== idx));
  };

  const handleSortNow = () => {
    const normalized = normalizeCuesClient(cues);
    onChange(normalized);
  };

  const handleSaveTranscript = async () => {
    if (!videoId) return;
    const valid = cues.filter(
      (c) => c.text.trim().length > 0 && Number.isFinite(c.start) && c.start >= 0
    );
    if (cues.length > 0 && valid.length !== cues.length) {
      onNotify?.(
        'Please enter non-empty text and valid timestamps for every segment before saving.',
        'error'
      );
      return;
    }

    try {
      setSaving(true);
      const saved = await saveVideoTranscript(videoId, valid);
      onChange(saved);
      const nextSt: TranscriptStatus = saved.length > 0 ? 'completed' : 'pending';
      setLocalStatus(nextSt);
      setLocalError('');
      onStatusChange?.(nextSt, '');
      onNotify?.(`Saved ${saved.length} transcript segments to Firebase.`, 'success');
    } catch (err: any) {
      onNotify?.(err?.response?.data?.message || 'Failed to save transcript.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAutoGenerate = async () => {
    const cleanUrl = String(videoUrl || '').trim();
    if (!cleanUrl) {
      onNotify?.(
        'Please upload a video or enter a Video URL before auto-generating the transcript.',
        'error'
      );
      return;
    }

    try {
      setGenerating(true);
      setLocalStatus('processing');
      setLocalError('');
      onStatusChange?.('processing', '');

      const res = await generateVideoTranscript(videoId, {
        videoUrl: cleanUrl,
        videoType,
      });

      onChange(res.transcript);
      setLocalStatus('completed');
      setLocalError('');
      onStatusChange?.('completed', '');
      onNotify?.(
        `Generated ${res.transcript.length} timestamped transcript segments automatically!`,
        'success'
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Could not generate transcript automatically.';
      setLocalStatus('failed');
      setLocalError(msg);
      onStatusChange?.('failed', msg);
      onNotify?.(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      if (videoId) {
        const imported = await importVideoTranscriptFile(videoId, file);
        onChange(imported);
        setLocalStatus('completed');
        setLocalError('');
        onStatusChange?.('completed', '');
        onNotify?.(`Imported ${imported.length} segments from ${file.name}.`, 'success');
      } else {
        const raw = await file.text();
        const parsed = parseSubtitleTextClient(raw);
        if (parsed.length === 0) {
          onNotify?.('No valid subtitle segments found in file.', 'error');
        } else {
          onChange(parsed);
          setLocalStatus('completed');
          setLocalError('');
          onStatusChange?.('completed', '');
          onNotify?.(
            `Parsed ${parsed.length} segments from ${file.name} (will save with lesson).`,
            'success'
          );
        }
      }
    } catch (err: any) {
      onNotify?.(err?.response?.data?.message || 'Failed to import subtitle file.', 'error');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const previewCues = normalizeCuesClient(cues).filter((cue) => {
    if (!previewSearch.trim()) return true;
    const q = previewSearch.trim().toLowerCase();
    return cue.text.toLowerCase().includes(q) || formatCueTime(cue.start).includes(q);
  });

  return (
    <div className="p-3.5 rounded-2xl bg-[#F5F7FA] border border-[#172B4D]/12 space-y-3">
      {/* Header + Processing Status + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <FileText className="w-4 h-4 text-[#143B7D]" />
          <span className="text-xs sm:text-sm font-bold text-[#172B4D]">
            Smart Video Transcript
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white border border-[#172B4D]/12 text-[#172B4D] text-[10px] font-bold">
            {cues.length} {cues.length === 1 ? 'segment' : 'segments'}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusMeta.badgeClass}`}
          >
            <StatusIcon
              className={`w-3 h-3 ${effectiveStatus === 'processing' ? 'animate-spin' : ''}`}
            />
            {statusMeta.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Auto-Generate / Regenerate Speech-to-Text */}
          <button
            type="button"
            disabled={generating || !videoUrl}
            onClick={handleAutoGenerate}
            title={
              videoUrl
                ? 'Automatically transcribe spoken audio via Speech-to-Text'
                : 'Add a video URL or upload a video first'
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8DB600] hover:bg-[#7CA800] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-2xs"
          >
            {generating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : cues.length > 0 ? (
              <RefreshCw className="w-3 h-3" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            <span>
              {generating
                ? 'Generating...'
                : cues.length > 0
                ? 'Regenerate'
                : 'Auto-Generate'}
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".vtt,.srt"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#172B4D]/15 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#172B4D] cursor-pointer disabled:opacity-50"
          >
            {importing ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileUp className="w-3 h-3" />}
            .VTT / .SRT
          </button>

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
              previewMode
                ? 'bg-[#172B4D] text-white border-[#172B4D]'
                : 'bg-white text-[#172B4D] border-[#172B4D]/15 hover:bg-slate-50'
            }`}
          >
            {previewMode ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{previewMode ? 'Edit' : 'Preview'}</span>
          </button>

          {!previewMode && (
            <button
              type="button"
              onClick={handleAddCue}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#172B4D]/15 hover:bg-slate-50 text-[11px] font-semibold text-[#143B7D] cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Add Segment
            </button>
          )}

          {videoId && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveTranscript}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#143B7D] hover:bg-[#0D2854] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              Save
            </button>
          )}
        </div>
      </div>

      {/* Processing Banner when Speech-to-Text is running */}
      {(generating || effectiveStatus === 'processing') && (
        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-[11px] flex items-start gap-2">
          <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0 mt-0.5" />
          <span>
            Generating Smart Video Transcript from audio... This process may take some time for longer videos, please wait.
          </span>
        </div>
      )}

      {/* Error Banner when Speech-to-Text fails */}
      {effectiveStatus === 'failed' && localError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </div>
      )}

      {/* Preview Mode (Shows Student View Before Publishing) */}
      {previewMode ? (
        <div className="rounded-xl border border-[#172B4D]/12 bg-white p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#172B4D]">
              Student Transcript Preview
            </span>
            <div className="relative w-48">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={previewSearch}
                onChange={(e) => setPreviewSearch(e.target.value)}
                placeholder="Search preview..."
                className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-slate-200 text-[11px] focus:outline-none focus:border-[#143B7D]"
              />
            </div>
          </div>

          {previewCues.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              {cues.length === 0
                ? 'No transcript segments yet.'
                : `No segments matching "${previewSearch}".`}
            </p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {previewCues.map((cue, idx) => (
                <div key={cue.id || idx} className="py-2 px-2 flex items-start gap-3 text-xs">
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-[#143B7D] shrink-0">
                    {formatCueTime(cue.start)}
                    {cue.end !== undefined ? ` – ${formatCueTime(cue.end)}` : ''}
                  </span>
                  <span className="text-slate-700 leading-relaxed">{cue.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : cues.length === 0 ? (
        <p className="text-[11px] text-slate-500 leading-relaxed">
          No transcript segments yet. Click <strong>Auto-Generate</strong> after adding a video URL, click{' '}
          <strong>Add Segment</strong>, or upload a <code>.vtt</code> / <code>.srt</code> file.
        </p>
      ) : (
        /* Editor Rows: Start time (sec), End time (sec), Spoken Text, Delete */
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {cues.map((cue, idx) => {
            const startVal = Number.isFinite(Number(cue.start)) ? Number(cue.start) : 0;
            const endVal = Number.isFinite(Number(cue.end ?? cue.endTime))
              ? Number(cue.end ?? cue.endTime)
              : Math.round(startVal + 5);

            return (
              <div
                key={cue.id || idx}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl bg-white border border-[#172B4D]/10"
              >
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-400">Start</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={`Segment ${idx + 1} start seconds`}
                      value={startVal}
                      onChange={(e) =>
                        handleUpdateCue(idx, { start: Math.max(0, Number(e.target.value) || 0) })
                      }
                      onBlur={handleSortNow}
                      className="w-16 px-2 py-1 rounded-md border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#143B7D]"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-400">End</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={`Segment ${idx + 1} end seconds`}
                      value={endVal}
                      onChange={(e) =>
                        handleUpdateCue(idx, { end: Math.max(0, Number(e.target.value) || 0) })
                      }
                      onBlur={handleSortNow}
                      className="w-16 px-2 py-1 rounded-md border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#143B7D]"
                    />
                  </div>

                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-[#143B7D] shrink-0">
                    {formatCueTime(startVal)}–{formatCueTime(endVal)}
                  </span>
                </div>

                <input
                  type="text"
                  aria-label={`Segment ${idx + 1} text`}
                  value={cue.text}
                  onChange={(e) => handleUpdateCue(idx, { text: e.target.value })}
                  placeholder="Spoken transcript line..."
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-md border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#143B7D]"
                />

                <button
                  type="button"
                  onClick={() => handleDeleteCue(idx)}
                  title="Delete segment"
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 self-end sm:self-center cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminTranscriptEditor;
