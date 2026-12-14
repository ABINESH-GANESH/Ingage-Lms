import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from './Toast.jsx';
import {
  formatNotification,
  getUserPortalRole,
  sanitizeNotificationMessage,
} from '../../utils/notifications';
import './toast.css';

export const ToastContext = createContext({
  showToast: () => null,
  notify: () => null,
  dismissToast: () => {},
});

const MAX_VISIBLE_TOASTS = 3;
const SIMPLE_DURATION_MS = 4500;
const ACTION_DURATION_MS = 8000;
const EXIT_ANIMATION_MS = 180;
const DEDUPE_WINDOW_MS = 1500;

let nextToastId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const exitTimersRef = useRef({});
  const recentKeysRef = useRef(new Map());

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

  const showToast = useCallback((message, optionsOrType = {}) => {
    if (!message) return null;

    // Support both showToast(msg, { onUndo, onView, type, role }) and showToast(msg, 'error')
    const opts =
      typeof optionsOrType === 'string'
        ? { type: optionsOrType }
        : optionsOrType || {};

    const type = opts.type || 'info';
    const role = opts.role || getUserPortalRole();
    const sanitizedMessage = sanitizeNotificationMessage(String(message), type, role);
    if (!sanitizedMessage) return null;

    // Prevent duplicate notifications for the same action within 1.5s
    const dedupeKey = `${type}:${sanitizedMessage}`;
    const now = Date.now();
    const lastFired = recentKeysRef.current.get(dedupeKey);
    if (lastFired && now - lastFired < DEDUPE_WINDOW_MS) {
      return null;
    }
    recentKeysRef.current.set(dedupeKey, now);

    // Prune old dedupe entries
    if (recentKeysRef.current.size > 25) {
      for (const [k, ts] of recentKeysRef.current.entries()) {
        if (now - ts > DEDUPE_WINDOW_MS) recentKeysRef.current.delete(k);
      }
    }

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
      message: sanitizedMessage,
      type: opts.type || (hasAction ? null : 'info'),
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
  }, []);

  const notify = useCallback(
    (notificationId, data = {}, options = {}) => {
      const role = options.role || getUserPortalRole();
      const formatted = formatNotification(notificationId, data, role);
      if (!formatted.allowed || !formatted.message) return null;
      return showToast(formatted.message, {
        ...options,
        type: options.type || formatted.type,
        role,
      });
    },
    [showToast]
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
    () => ({ showToast, notify, dismissToast }),
    [showToast, notify, dismissToast]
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
