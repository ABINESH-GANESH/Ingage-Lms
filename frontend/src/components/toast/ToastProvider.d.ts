import React from 'react';
import { ShowToastFn } from './useToast';

export const ToastContext: React.Context<{
  showToast: ShowToastFn;
  dismissToast: (id: string) => void;
}>;

export function ToastProvider(props: { children: React.ReactNode }): React.ReactElement;
export default ToastProvider;
