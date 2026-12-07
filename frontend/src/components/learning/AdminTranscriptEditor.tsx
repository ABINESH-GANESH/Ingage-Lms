import React, { useRef, useState } from 'react';
import { FileText, FileUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import {
  TranscriptCue,
  formatCueTime,
  importVideoTranscriptFile,
  normalizeCuesClient,
  parseSubtitleTextClient,
  saveVideoTranscript,
} from '../../api/videoTranscriptApi';

interface AdminTranscriptEditorProps {
  videoId?: string | null;
  cues: TranscriptCue[];
  onChange: (cues: TranscriptCue[]) => void;
  onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminTranscriptEditor: React.FC<AdminTranscriptEditorProps> = ({
  videoId,
  cues,
  onChange,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleAddCue = () => {
    const lastStart = cues.length > 0 ? Math.max(...cues.map((c) => Number(c.start) || 0)) : -20;
    const nextStart = Math.max(0, Math.round(lastStart + 20));
    onChange([...cues, { start: nextStart, text: '' }]);
  };

  const handleUpdateCue = (idx: number, patch: Partial<TranscriptCue>) => {
    const next = cues.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange(next);
  };

  const handleDeleteCue = (idx: number) => {
    onChange(cues.filter((_, i) => i !== idx));
  };

  const handleSaveTranscript = async () => {
    if (!videoId) return;
    const valid = cues.filter((c) => c.text.trim().length > 0 && Number.isFinite(c.start) && c.start >= 0);
    if (cues.length > 0 && valid.length !== cues.length) {
      onNotify?.('Please enter non-empty text and valid seconds for every cue before saving.', 'error');
      return;
    }

    try {
      setSaving(true);
      const saved = await saveVideoTranscript(videoId, valid);
      onChange(saved);
      onNotify?.(`Saved ${saved.length} transcript cues.`, 'success');
    } catch (err: any) {
      onNotify?.(err?.response?.data?.message || 'Failed to save transcript.', 'error');
    } finally {
      setSaving(false);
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
        onNotify?.(`Imported ${imported.length} cues from ${file.name}.`, 'success');
      } else {
        const raw = await file.text();
        const parsed = parseSubtitleTextClient(raw);
        if (parsed.length === 0) {
          onNotify?.('No valid cues found in subtitle file.', 'error');
        } else {
          onChange(parsed);
          onNotify?.(`Parsed ${parsed.length} cues from ${file.name} (will save with activity).`, 'success');
        }
      }
    } catch (err: any) {
      onNotify?.(err?.response?.data?.message || 'Failed to import subtitle file.', 'error');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSortNow = () => {
    const normalized = normalizeCuesClient(cues);
    onChange(normalized);
  };

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-[#0B537D]" />
          <span className="text-xs sm:text-sm font-semibold text-slate-800">
            Synced Video Transcript
          </span>
          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0B537D] text-[10px] font-bold">
            {cues.length} {cues.length === 1 ? 'cue' : 'cues'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
          >
            {importing ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileUp className="w-3 h-3" />}
            Upload .VTT / .SRT
          </button>

          <button
            type="button"
            onClick={handleAddCue}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-semibold text-[#0B537D] cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            Add Cue
          </button>

          {videoId && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveTranscript}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#0B537D] hover:bg-[#084163] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              Save Transcript
            </button>
          )}
        </div>
      </div>

      {cues.length === 0 ? (
        <p className="text-[11px] text-slate-500">
          No cues added yet. Click <strong>Add Cue</strong> or upload a <code>.vtt</code> / <code>.srt</code> file.
        </p>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {cues.map((cue, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-lg bg-white border border-slate-200"
            >
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="number"
                  min={0}
                  step="1"
                  aria-label={`Cue ${idx + 1} start seconds`}
                  value={Number.isFinite(cue.start) ? cue.start : 0}
                  onChange={(e) =>
                    handleUpdateCue(idx, { start: Math.max(0, Number(e.target.value) || 0) })
                  }
                  onBlur={handleSortNow}
                  className="w-20 px-2 py-1 rounded-md border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0B537D]"
                  placeholder="sec"
                />
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-[#1A73E8] shrink-0">
                  {formatCueTime(cue.start)}
                </span>
              </div>

              <input
                type="text"
                aria-label={`Cue ${idx + 1} text`}
                value={cue.text}
                onChange={(e) => handleUpdateCue(idx, { text: e.target.value })}
                placeholder="Spoken transcript line..."
                className="flex-1 min-w-0 px-2.5 py-1 rounded-md border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#0B537D]"
              />

              <button
                type="button"
                onClick={() => handleDeleteCue(idx)}
                title="Delete cue"
                className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 self-end sm:self-center cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminTranscriptEditor;
