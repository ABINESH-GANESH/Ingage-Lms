import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface SuccessModalProps {
  isOpen: boolean;
  title: string;
  subtitle: string;
  successTitle: string;
  message: string;
  onClose: () => void;
  userName?: string;
  provider?: 'google' | 'github' | 'email' | 'admin' | 'inspector' | string;
  redirectPath?: string;
  onNavigate?: (path: string) => void;
}

export function SuccessModal({
  isOpen,
  title,
  subtitle,
  successTitle,
  message,
  onClose,
  userName,
  provider,
}: SuccessModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isGoogle =
    provider === 'google' || subtitle.toLowerCase().includes('google');
  const headingText = userName ? `Welcome back, ${userName}!` : title;

  return (
    <div
      id="success-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="success-modal-card"
        className="relative w-full max-w-[430px] bg-white rounded-[28px] shadow-[0_24px_64px_rgba(15,23,42,0.24)] border-2 border-[#a3e635]/40 overflow-hidden px-6 sm:px-8 pt-7 pb-8 text-center animate-in zoom-in-95 duration-200"
      >
        {/* Top-Right Close Button */}
        <button
          id="success-modal-close-btn"
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4 stroke-[2.2]" />
        </button>

        {/* Centered Brand Logo */}
        <div className="flex flex-col items-center">
          <img
            src="/ingage-logo.png"
            alt="InGage EduTech"
            className="h-14 sm:h-16 w-auto object-contain select-none"
          />

          {/* Provider Pill Badge */}
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.08)] text-xs font-semibold text-slate-700">
            {isGoogle ? (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#84cc16] shrink-0" aria-hidden="true" />
            )}
            <span>{subtitle || 'Signed in successfully'}</span>
          </div>
        </div>

        {/* Teal & Lime Concentric Checkmark Medallion */}
        <div className="my-6 flex items-center justify-center animate-in zoom-in-75 duration-300">
          <svg
            className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-[0_10px_22px_rgba(13,138,130,0.22)]"
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="56" fill="#0D8A82" stroke="#086762" strokeWidth="3" />
            <circle
              cx="60"
              cy="60"
              r="45"
              stroke="#65E08F"
              strokeWidth="2.5"
              strokeDasharray="195 28"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx="60" cy="60" r="36" stroke="#84CC16" strokeWidth="1.5" opacity="0.55" />
            <path
              d="M40 61.5L54 75L81 45"
              stroke="#A3E635"
              strokeWidth="11"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Welcome & Status Headings */}
        <h2
          id="success-modal-title"
          className="text-xl sm:text-2xl font-extrabold text-[#0F2442] tracking-tight leading-snug"
        >
          {headingText}
        </h2>
        <p className="text-lg sm:text-[21px] font-bold text-[#0F2442] mt-1">
          {successTitle}
        </p>

        {/* Redirecting Status + Teal/Lime Spinner */}
        <div className="mt-4 flex items-center justify-center gap-2.5 text-xs sm:text-sm text-slate-600 font-medium">
          <span>{message}</span>
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-full shrink-0 animate-spin"
            style={{
              background: 'conic-gradient(from 0deg, #0D8A82 0%, #84CC16 65%, #e2e8f0 65% 100%)',
              WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 3px))',
              mask: 'radial-gradient(farthest-side, transparent calc(100% - 3.5px), #000 calc(100% - 3px))',
            }}
          />
        </div>
      </div>
    </div>
  );
}
