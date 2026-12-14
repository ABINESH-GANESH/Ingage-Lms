import React from 'react';
import { NotifyFn, ShowToastFn } from './useToast';

export const ToastContext: React.Context<{
  showToast: ShowToastFn;
  notify: NotifyFn;
  dismissToast: (id: string) => void;
}>;

export function ToastProvider(props: { children: React.ReactNode }): React.ReactElement;
export default ToastProvider;
