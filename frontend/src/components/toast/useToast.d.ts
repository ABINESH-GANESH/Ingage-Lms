export type ToastType = 'success' | 'error' | 'info';

export interface ToastOptions {
  type?: ToastType;
  onUndo?: () => void;
  onView?: () => void;
  duration?: number;
}

export type ShowToastFn = (
  message: string,
  optionsOrType?: ToastOptions | ToastType
) => string | null;

export function useToast(): {
  showToast: ShowToastFn;
  dismissToast: (id: string) => void;
}
