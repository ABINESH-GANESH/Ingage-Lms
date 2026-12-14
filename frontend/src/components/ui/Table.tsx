import React from 'react';

export interface DataTableProps {
  children: React.ReactNode;
  className?: string;
}

export const DataTable: React.FC<DataTableProps> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden ${className}`}>
    <div className="overflow-x-auto custom-scrollbar">
      <table className="w-full text-left border-collapse text-sm">{children}</table>
    </div>
  </div>
);

export const TableHead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className = '',
  children,
  ...rest
}) => (
  <thead
    className={`bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600 ${className}`}
    {...rest}
  >
    {children}
  </thead>
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className = '',
  children,
  ...rest
}) => (
  <tr className={`border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70 transition-colors ${className}`} {...rest}>
    {children}
  </tr>
);
