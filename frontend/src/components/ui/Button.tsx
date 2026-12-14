import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#143B7D] text-white hover:bg-[#0D2854] border border-transparent shadow-xs focus-visible:ring-[#143B7D]/35',
  secondary:
    'bg-white text-[#172B4D] hover:bg-slate-50 border border-slate-300 shadow-2xs focus-visible:ring-[#143B7D]/25',
  accent:
    'bg-[#8DB600] text-white hover:bg-[#7CA800] border border-transparent shadow-xs focus-visible:ring-[#8DB600]/35',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-100 hover:text-[#172B4D] border border-transparent focus-visible:ring-slate-300',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 border border-transparent shadow-xs focus-visible:ring-rose-500/35',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
};

export default Button;
