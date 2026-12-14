import React from 'react';
import { Search, X } from 'lucide-react';

interface BaseFieldProps {
  label?: string;
  error?: string;
  hint?: string;
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
  leftIcon?: React.ReactNode;
}

const BASE_INPUT_CLASSES =
  'w-full rounded-xl border border-slate-300 bg-white text-sm text-[#172B4D] placeholder:text-slate-400 transition-colors focus:outline-none focus:border-[#143B7D] focus:ring-2 focus:ring-[#143B7D]/15 disabled:bg-slate-50 disabled:text-slate-500';

export const Input: React.FC<InputProps> = ({
  label,
  error,
  hint,
  leftIcon,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#172B4D]">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={`${BASE_INPUT_CLASSES} h-10 ${leftIcon ? 'pl-9 pr-3.5' : 'px-3.5'} ${
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''
          } ${className}`}
          {...rest}
        />
      </div>
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement>, BaseFieldProps {}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  hint,
  className = '',
  id,
  children,
  ...rest
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[#172B4D]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`${BASE_INPUT_CLASSES} h-10 px-3 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
};

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    BaseFieldProps {}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  hint,
  className = '',
  id,
  ...rest
}) => {
  const textareaId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-xs font-semibold text-[#172B4D]">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`${BASE_INPUT_CLASSES} py-2.5 px-3.5 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : ''
        } ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
};

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
  ariaLabel = 'Search',
}) => (
  <div className={`relative ${className}`}>
    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={`${BASE_INPUT_CLASSES} h-10 pl-9 pr-9`}
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#172B4D] rounded-md cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);
