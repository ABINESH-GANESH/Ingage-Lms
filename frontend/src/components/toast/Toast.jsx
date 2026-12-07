import React, { useEffect, useRef, useState } from 'react';

export function Toast({ toast, onDismiss }) {
  const { id, message, type, onUndo, onView, duration, isExiting } = toast;
  const hasUndo = typeof onUndo === 'function';
  const hasView = typeof onView === 'function';
  const isActionToast = hasUndo || hasView;

  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(duration);
  const startTimeRef = useRef(Date.now());
  const timerRef = useRef(null);

  useEffect(() => {
    if (isExiting || paused) return undefined;

    startTimeRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      onDismiss(id);
    }, Math.max(0, remainingRef.current));

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const elapsed = Date.now() - startTimeRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [id, onDismiss, paused, isExiting]);

  const handleUndoClick = () => {
    if (hasUndo) onUndo();
    onDismiss(id);
  };

  const handleViewClick = () => {
    if (hasView) onView();
    onDismiss(id);
  };

  const role = type === 'error' ? 'alert' : 'status';
  const ariaLive = type === 'error' ? 'assertive' : 'polite';

  return (
    <div
      role={role}
      aria-live={ariaLive}
      className={`ingage-toast ${isExiting ? 'ingage-toast-exiting' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="ingage-toast-content">
        {!isActionToast && type && (
          <span
            aria-hidden="true"
            className={`ingage-toast-dot ingage-toast-dot--${type}`}
          />
        )}
        <p className="ingage-toast-message">{message}</p>
      </div>

      {isActionToast && (
        <div className="ingage-toast-actions">
          {hasUndo && (
            <button
              type="button"
              onClick={handleUndoClick}
              className="ingage-toast-action-btn"
            >
              Undo
            </button>
          )}
          {hasView && (
            <button
              type="button"
              onClick={handleViewClick}
              className="ingage-toast-action-btn"
            >
              View message
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => onDismiss(id)}
        className="ingage-toast-close-btn"
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default Toast;
