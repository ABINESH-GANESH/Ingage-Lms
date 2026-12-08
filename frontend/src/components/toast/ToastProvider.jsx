import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from './Toast.jsx';
import './toast.css';

export const ToastContext = createContext({
  showToast: () => {},
  dismissToast: () => {},
});

const MAX_VISIBLE_TOASTS = 3;
const SIMPLE_DURATION_MS = 5000;
const ACTION_DURATION_MS = 8000;
const EXIT_ANIMATION_MS = 180;

let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const exitTimersRef = useRef({});

  const removeImmediately = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (exitTimersRef.current[id]) {
      window.clearTimeout(exitTimersRef.current[id]);
      delete exitTimersRef.current[id];
    }
  }, []);

  const dismissToast = useCallback(
    (id) => {
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isExiting: true } : t))
      );
      if (exitTimersRef.current[id]) {
        window.clearTimeout(exitTimersRef.current[id]);
      }
      exitTimersRef.current[id] = window.setTimeout(() => {
        removeImmediately(id);
      }, EXIT_ANIMATION_MS);
    },
    [removeImmediately]
  );

  const showToast = useCallback(
    (message, optionsOrType = {}) => {
      if (!message) return null;

      // Support both showToast(msg, { onUndo, onView, type }) and legacy showToast(msg, 'error')
      const opts =
        typeof optionsOrType === 'string'
          ? { type: optionsOrType }
          : optionsOrType || {};

      const hasAction =
        typeof opts.onUndo === 'function' || typeof opts.onView === 'function';
      const duration =
        typeof opts.duration === 'number'
          ? opts.duration
          : hasAction
          ? ACTION_DURATION_MS
          : SIMPLE_DURATION_MS;

      const id = `toast-${nextToastId++}`;
      const newToast = {
        id,
        message: String(message),
        type: opts.type || null,
        onUndo: typeof opts.onUndo === 'function' ? opts.onUndo : undefined,
        onView: typeof opts.onView === 'function' ? opts.onView : undefined,
        duration,
        isExiting: false,
      };

      setToasts((prev) => {
        const updated = [...prev, newToast];
        if (updated.length > MAX_VISIBLE_TOASTS) {
          return updated.slice(updated.length - MAX_VISIBLE_TOASTS);
        }
        return updated;
      });

      return id;
    },
    []
  );

  // Dismiss latest active toast when pressing Escape
  useEffect(() => {
    if (toasts.length === 0) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        const active = toasts.filter((t) => !t.isExiting);
        const latest = active[active.length - 1];
        if (latest) {
          dismissToast(latest.id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toasts, dismissToast]);

  useEffect(() => {
    const timers = exitTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const contextValue = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {toasts.length > 0 && (
        <div
          className="ingage-toast-viewport"
          aria-label="Notifications"
        >
          {toasts.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export default ToastProvider;
