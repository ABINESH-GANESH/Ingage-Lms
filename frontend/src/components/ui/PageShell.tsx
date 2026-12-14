import React from 'react';

export const PageContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);

export interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  className?: string;
}

export const PageHero: React.FC<PageHeroProps> = ({
  eyebrow,
  title,
  description,
  actions,
  breadcrumb,
  className = '',
}) => (
  <section className={`bg-white border-b border-slate-200/90 py-8 sm:py-10 ${className}`}>
    <PageContainer>
      {breadcrumb && <div className="mb-3">{breadcrumb}</div>}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-3xl">
          {eyebrow && (
            <span className="inline-block text-xs font-mono font-semibold uppercase tracking-wider text-[#5B7A00] bg-[#F4FBE8] border border-[#8DB600]/30 px-2.5 py-0.5 rounded-full mb-2.5">
              {eyebrow}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight">
            {title}
          </h1>
          {description && (
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </PageContainer>
  </section>
);
