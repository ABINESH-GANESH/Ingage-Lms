import React from 'react';
import { ChevronLeft, ChevronRight, Inbox, Loader2 } from 'lucide-react';
import { Button } from './Button';

export const LoadingSpinner: React.FC<{ label?: string; className?: string }> = ({
  label = 'Loading...',
  className = '',
}) => (
  <div className={`flex flex-col items-center justify-center gap-2.5 py-12 text-slate-500 ${className}`}>
    <Loader2 className="w-6 h-6 animate-spin text-[#143B7D]" />
    {label && <span className="text-xs font-medium">{label}</span>}
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse bg-slate-200/80 rounded-lg ${className}`} />
);

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => (
  <div
    className={`bg-white rounded-2xl border border-slate-200/90 p-8 sm:p-10 text-center shadow-xs ${className}`}
  >
    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
      {icon || <Inbox className="w-6 h-6" />}
    </div>
    <h3 className="text-base font-bold text-[#172B4D]">{title}</h3>
    {description && <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>}
    {actionLabel && onAction && (
      <div className="mt-4">
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  className = '',
}) => {
  if (totalPages <= 1) return null;
  return (
    <div className={`flex items-center justify-between gap-3 pt-4 ${className}`}>
      <span className="text-xs font-mono text-slate-500">
        Page {page} of {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
        >
          Prev
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
};
