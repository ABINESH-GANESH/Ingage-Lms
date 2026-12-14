import { NOTIFICATIONS, PortalRole } from '../../utils/notifications';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  type?: ToastType;
  role?: PortalRole;
  onUndo?: () => void;
  onView?: () => void;
  duration?: number;
}

export type ShowToastFn = (
  message: string,
  optionsOrType?: ToastOptions | ToastType
) => string | null;

export type NotifyFn = (
  notificationId: keyof typeof NOTIFICATIONS,
  data?: Record<string, any>,
  options?: ToastOptions
) => string | null;

export function useToast(): {
  showToast: ShowToastFn;
  notify: NotifyFn;
  dismissToast: (id: string) => void;
};
