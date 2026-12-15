import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ClipboardList,
  Clock,
  Edit2,
  HelpCircle,
  LayoutGrid,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';

export interface IngageHeroBannerProps {
  badgeLabel: 'Course' | 'Module';
  published?: boolean;
  showPublishBadge?: boolean;
  title: string;
  onEditTitle?: () => void;
  editTitleTooltip?: string;
  metaPills: string[];
  ctaLabel: string;
  onCtaClick: () => void;
  ctaDisabled?: boolean;
  progressPercentage: number;
  points: number | string;
}

export const IngageHeroBanner: React.FC<IngageHeroBannerProps> = ({
  badgeLabel,
  published = true,
  showPublishBadge = true,
  title,
  onEditTitle,
  editTitleTooltip = 'Edit details',
  metaPills,
  ctaLabel,
  onCtaClick,
  ctaDisabled = false,
  progressPercentage,
  points,
}) => {
  const safeProgress = Math.max(0, Math.min(100, Number(progressPercentage) || 0));

  return (
    <section className="relative">
      <div className="relative rounded-[24px] sm:rounded-[28px] bg-gradient-to-br from-[#071E3E] via-[#0B2D5C] to-[#08244B] text-white px-5 sm:px-9 pt-5 sm:pt-7 pb-6 sm:pb-8 shadow-xl overflow-hidden border border-[#1A437A]/60">
        {/* Subtle matrix/ambient glows */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(148, 210, 255, 0.35) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
          aria-hidden="true"
        />
        <div className="absolute -top-16 right-16 w-72 h-72 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 right-1/3 w-64 h-64 rounded-full bg-[#8CC63F]/15 blur-3xl pointer-events-none" />

        {/* Official InGage EduTech Logo Badge (top-right) */}
        <div className="hidden sm:flex absolute top-5 right-6 z-20 bg-white rounded-xl px-3 py-1.5 shadow-md items-center justify-center">
          <img
            src="/ingage-logo.png"
            alt="InGage EduTech"
            className="h-7 w-auto object-contain"
          />
        </div>

        {/* Right-side Inline SVG LMS + AI Circuit Illustration (coded, no external image) */}
        <div
          className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2 w-[300px] h-[190px] pointer-events-none select-none opacity-95"
          aria-hidden="true"
        >
          <svg viewBox="0 0 320 200" className="w-full h-full">
            <defs>
              <linearGradient id="ingageOrbitGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#8CC63F" stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id="ingageBookFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
            </defs>

            {/* Circuit traces left & right */}
            <g stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.3" fill="none">
              <path d="M20 96 H72 M28 80 H60 L72 90 M28 112 H60 L72 102" />
              <path d="M235 96 H295 M245 80 H282 L294 90 M245 112 H282 L294 102" />
              <circle cx="20" cy="96" r="2.5" fill="#8CC63F" stroke="none" />
              <circle cx="295" cy="96" r="2.5" fill="#67E8F9" stroke="none" />
            </g>

            {/* Left AI Brain Circuit Icon */}
            <g transform="translate(36, 72)" stroke="#67E8F9" strokeOpacity="0.7" strokeWidth="1.5" fill="none">
              <circle cx="22" cy="24" r="18" strokeDasharray="3 3" strokeOpacity="0.4" />
              <path d="M22 10 C15 10 11 15 11 21 C11 24 12 26 14 28 C12 31 14 36 19 36 H22 V10 Z" />
              <path d="M22 14 H28 M22 21 H31 M22 28 H28" stroke="#8CC63F" />
              <circle cx="29" cy="14" r="1.8" fill="#8CC63F" stroke="none" />
              <circle cx="32" cy="21" r="1.8" fill="#8CC63F" stroke="none" />
              <circle cx="29" cy="28" r="1.8" fill="#8CC63F" stroke="none" />
            </g>

            {/* Right AI Chip Brain Icon */}
            <g transform="translate(242, 72)" stroke="#67E8F9" strokeOpacity="0.7" strokeWidth="1.5" fill="none">
              <path d="M18 10 C10 10 6 16 6 23 C6 30 11 36 19 36 H27 C33 36 37 31 37 24 C37 16 31 10 23 10 Z" />
              <rect x="16" y="18" width="11" height="10" rx="2" stroke="#8CC63F" />
              <text x="17.8" y="25.5" fontSize="6.5" fontWeight="700" fill="#8CC63F" stroke="none">
                AI
              </text>
            </g>

            {/* Graduation Cap Top Right */}
            <g transform="translate(200, 12)" stroke="#67E8F9" strokeOpacity="0.75" strokeWidth="1.5" fill="none">
              <polygon points="22,6 42,14 22,22 2,14" fill="#38BDF8" fillOpacity="0.12" />
              <path d="M10 17 V25 C10 28 34 28 34 25 V17" />
              <path d="M38 16 V26" stroke="#8CC63F" />
            </g>

            {/* Center Glowing Radar Circle */}
            <circle cx="160" cy="96" r="58" stroke="#38BDF8" strokeOpacity="0.25" strokeWidth="1.5" fill="#0EA5E9" fillOpacity="0.06" />
            <circle cx="160" cy="96" r="46" stroke="#8CC63F" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="6 4" fill="none" />

            {/* Tilted Orbitals */}
            <ellipse
              cx="160"
              cy="96"
              rx="74"
              ry="24"
              transform="rotate(-22 160 96)"
              stroke="url(#ingageOrbitGlow)"
              strokeWidth="1.6"
              fill="none"
            />
            <ellipse
              cx="160"
              cy="96"
              rx="74"
              ry="24"
              transform="rotate(22 160 96)"
              stroke="url(#ingageOrbitGlow)"
              strokeWidth="1.3"
              strokeOpacity="0.6"
              fill="none"
            />

            {/* Orbit Stars */}
            <circle cx="96" cy="116" r="2.5" fill="#8CC63F" />
            <circle cx="222" cy="74" r="2.8" fill="#A3E635" />
            <circle cx="226" cy="118" r="2" fill="#67E8F9" />

            {/* Center Open LMS Book */}
            <g transform="translate(124, 68)">
              <rect x="-2" y="2" width="76" height="52" rx="6" fill="#0F172A" fillOpacity="0.45" />
              {/* Left Page */}
              <path
                d="M4 6 Q20 2 36 8 V50 Q20 45 4 49 Z"
                fill="url(#ingageBookFill)"
                stroke="#94A3B8"
                strokeWidth="1"
              />
              {/* Right Page */}
              <path
                d="M68 6 Q52 2 36 8 V50 Q52 45 68 49 Z"
                fill="url(#ingageBookFill)"
                stroke="#94A3B8"
                strokeWidth="1"
              />
              <text x="11" y="21" fontSize="9.5" fontWeight="800" fill="#0B2D5C" fontFamily="sans-serif">
                LMS
              </text>
              <line x1="11" y1="27" x2="29" y2="27" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="11" y1="32" x2="27" y2="32" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="43" y1="16" x2="61" y2="16" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="43" y1="22" x2="61" y2="22" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
              {/* Green Ribbon Seal */}
              <circle cx="53" cy="34" r="6.5" fill="#8CC63F" />
              <path d="M50.5 34 L52.3 35.8 L55.8 32" stroke="#FFFFFF" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Left Content */}
        <div className="relative z-10 max-w-2xl space-y-3.5">
          {/* Top Tag Row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-100 text-xs font-medium backdrop-blur-xs">
              <LayoutGrid className="w-3.5 h-3.5 text-cyan-300" />
              <span>{badgeLabel}</span>
            </span>

            {showPublishBadge && (
              <span
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                  published
                    ? 'bg-[#8CC63F] text-[#071E3E]'
                    : 'bg-amber-400 text-[#071E3E]'
                }`}
              >
                {published ? 'Published' : 'Draft'}
              </span>
            )}
          </div>

          {/* Main Title + Edit Pencil */}
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-white leading-tight">
              {title}
            </h1>
            {onEditTitle && (
              <button
                type="button"
                onClick={onEditTitle}
                title={editTitleTooltip}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Metadata Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {metaPills.filter(Boolean).map((pill, i) => (
              <span
                key={i}
                className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-200 text-[11px] sm:text-xs font-medium backdrop-blur-xs"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Progress Capsule */}
        <div className="relative z-10 mt-6 sm:mt-7 rounded-full border border-white/15 bg-[#051630]/85 backdrop-blur-md p-1.5 sm:p-2 flex items-center gap-3 shadow-inner">
          <button
            type="button"
            onClick={onCtaClick}
            disabled={ctaDisabled}
            className="inline-flex items-center gap-2 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-white hover:bg-slate-100 text-[#071E3E] text-xs sm:text-sm font-bold shadow-sm transition-all shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#071E3E]" />
            <span>{ctaLabel}</span>
          </button>

          <div
            className="flex-1 h-2.5 rounded-full bg-[#0C2B54] overflow-hidden min-w-[50px]"
            title={`${safeProgress}%`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8CC63F] to-[#A6E24F] shadow-[0_0_10px_rgba(140,198,63,0.65)] transition-all duration-500"
              style={{ width: `${safeProgress > 0 ? Math.max(safeProgress, 4) : 0}%` }}
            />
          </div>

          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold shrink-0"
            title={`${points} points`}
          >
            <Star className="w-3.5 h-3.5 fill-[#FBBC04] text-[#FBBC04]" />
            <span>{points}</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export interface IngageFolderCardProps {
  index: number;
  ribbonLabel: string; // e.g. "MODULE" or "LESSON" | "QUIZ" | "BADGE" | "SURVEY"
  pillLabel: string; // e.g. "Module" or "Lesson" | "Check" | "Completion" | "Survey"
  title: string;
  duration?: string;
  progressPercentage?: number;
  showProgressBar?: boolean;
  completed?: boolean;
  requiredBadge?: boolean;
  cardKind?: 'module' | 'lesson' | 'quiz' | 'completion' | 'survey';
  onClick: () => void;
  showAdminControls?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  editTooltip?: string;
  deleteTooltip?: string;
}

export const IngageFolderCard: React.FC<IngageFolderCardProps> = ({
  index,
  ribbonLabel,
  pillLabel,
  title,
  duration,
  progressPercentage = 0,
  showProgressBar = false,
  completed = false,
  requiredBadge = false,
  cardKind = 'module',
  onClick,
  showAdminControls = false,
  onEdit,
  onDelete,
  editTooltip = 'Edit',
  deleteTooltip = 'Delete',
}) => {
  const numStr = String(index + 1).padStart(2, '0');
  const safePct = Math.max(0, Math.min(100, Math.round(Number(progressPercentage) || 0)));

  const renderTopIcon = () => {
    if (cardKind === 'quiz') return <HelpCircle className="w-5 h-5 text-slate-300/75" />;
    if (cardKind === 'completion') return <Award className="w-5 h-5 text-slate-300/75" />;
    if (cardKind === 'survey') return <ClipboardList className="w-5 h-5 text-slate-300/75" />;
    return <BookOpen className="w-5 h-5 text-slate-300/75" />;
  };

  return (
    <article
      onClick={onClick}
      className="group relative cursor-pointer pt-2 transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Top-left stepped folder tab */}
      <div className="w-36 h-3.5 bg-[#0A2246] rounded-t-xl border-t border-x border-[#1B3C70]/70 ml-0.5" />

      {/* Main Folder Body */}
      <div className="relative bg-gradient-to-br from-[#0A2246] via-[#0D2B57] to-[#081C3B] rounded-b-[18px] rounded-tr-[18px] border border-[#1B3C70]/70 border-b-[4px] border-b-white shadow-[0_10px_24px_rgba(7,30,62,0.16)] group-hover:shadow-[0_14px_30px_rgba(7,30,62,0.25)] px-5 pb-5 pt-4 min-h-[196px] flex flex-col justify-between transition-all">
        {/* Vertical Lime-Green Ribbon Bookmark */}
        <div className="absolute -top-3.5 left-4 z-10 w-12 rounded-b-xl bg-gradient-to-b from-[#96D143] to-[#7EB832] text-[#071E3E] py-1.5 px-1 text-center shadow-md">
          <div className="text-[8px] font-extrabold uppercase tracking-wider leading-tight opacity-90">
            {ribbonLabel}
          </div>
          <div className="text-lg font-extrabold leading-none mt-0.5">{numStr}</div>
        </div>

        {/* Admin Hover Controls */}
        {showAdminControls && (onEdit || onDelete) && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 right-11 z-20 flex items-center gap-1 bg-[#071834]/95 border border-white/20 rounded-full px-2 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
          >
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                title={editTooltip}
                className="p-1 text-slate-200 hover:text-[#96D143] transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                title={deleteTooltip}
                className="p-1 text-slate-300 hover:text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Top Row: Optional Required Badge + Top-Right Icon */}
        <div className="flex items-center justify-between gap-2 pl-14 min-h-[24px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {requiredBadge && (
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 text-[10px] font-semibold">
                Required
              </span>
            )}
          </div>
          <div className="shrink-0">{renderTopIcon()}</div>
        </div>

        {/* Title */}
        <div className="mt-4">
          <h3 className="text-base sm:text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-[#B9EC6D] transition-colors">
            {title}
          </h3>
        </div>

        {/* Bottom Row: Duration + Lime Arrow/Check Button */}
        <div className="pt-4 mt-auto flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-medium">
            <Clock className="w-3.5 h-3.5 text-slate-300" />
            <span>{duration || '15 min'}</span>
          </span>

          {completed ? (
            <span
              title="Completed"
              className="w-9 h-9 rounded-full bg-[#8CC63F] text-[#071E3E] flex items-center justify-center shadow-sm"
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
          ) : (
            <span className="w-9 h-9 rounded-full bg-[#8CC63F] group-hover:bg-[#A0DA4E] text-[#071E3E] flex items-center justify-center shadow-sm transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
};

export interface IngageAddFolderCardProps {
  title: string;
  subtitle: string;
  onClick: () => void;
}

export const IngageAddFolderCard: React.FC<IngageAddFolderCardProps> = ({
  title,
  subtitle,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative cursor-pointer pt-2 text-left w-full transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Dashed folder tab */}
      <div className="w-36 h-3.5 bg-white rounded-t-xl border-t-2 border-x-2 border-dashed border-slate-300 group-hover:border-[#8CC63F] ml-0.5 transition-colors" />

      {/* Dashed Folder Body */}
      <div className="bg-white hover:bg-slate-50/70 rounded-b-[18px] rounded-tr-[18px] border-2 border-dashed border-slate-300 group-hover:border-[#8CC63F] p-6 min-h-[196px] flex flex-col items-center justify-center text-center space-y-2.5 transition-colors">
        <div className="w-11 h-11 rounded-full bg-[#8CC63F] group-hover:bg-[#7BB332] text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div className="font-bold text-sm text-[#0A2246]">{title}</div>
        <p className="text-xs text-slate-500 max-w-[210px] leading-relaxed">{subtitle}</p>
      </div>
    </button>
  );
};
