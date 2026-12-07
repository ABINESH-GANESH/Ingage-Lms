import React from 'react';
import { useToast } from './useToast.js';

export function ToastDemo() {
  const { showToast } = useToast();

  return (
    <div className="inline-flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
      <button
        type="button"
        onClick={() => showToast('Access authorized.', { type: 'success' })}
        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
      >
        Simple toast
      </button>

      <button
        type="button"
        onClick={() =>
          showToast('Message sent', {
            onUndo: () => showToast('Send undone.', { type: 'info' }),
            onView: () => showToast('Opening message...', { type: 'info' }),
          })
        }
        className="px-4 py-2 rounded-xl bg-[#3b8eea] hover:brightness-110 text-white text-sm font-semibold transition-all cursor-pointer"
      >
        Message sent (Undo + View)
      </button>

      <button
        type="button"
        onClick={() =>
          showToast('Changes saved', {
            onUndo: () => showToast('Reverted changes.', { type: 'info' }),
          })
        }
        className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
      >
        Only Undo
      </button>
    </div>
  );
}

export default ToastDemo;
