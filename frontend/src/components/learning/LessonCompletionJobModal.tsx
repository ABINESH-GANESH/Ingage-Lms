import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  Award,
  Briefcase,
  ExternalLink,
  Building2,
  MapPin,
  TrendingUp,
  Monitor,
  Headset,
  Network,
  Server,
} from 'lucide-react';
import { LessonCelebrationPayload } from '../../api/courseJobApi';
import { INGAGE_LOGO_DATA_URI } from '../../assets/logo';

interface LessonCompletionJobModalProps {
  isOpen: boolean;
  celebrationData: LessonCelebrationPayload | null;
  onClose: () => void;
  onContinueLearning: () => void;
  onViewCertificate?: () => void;
  onNavigate?: (path: string) => void;
}

/**
 * Select a role-specific Lucide icon dynamically based on job title / category.
 */
function renderJobRoleIcon(title?: string, skills?: string[]) {
  const haystack = `${title || ''} ${Array.isArray(skills) ? skills.join(' ') : ''}`.toLowerCase();

  if (haystack.includes('help desk') || haystack.includes('helpdesk') || haystack.includes('customer support') || haystack.includes('service desk')) {
    return <Headset className="w-3.5 h-3.5 text-purple-600" />;
  }
  if (haystack.includes('network')) {
    return <Network className="w-3.5 h-3.5 text-purple-600" />;
  }
  if (haystack.includes('server') || haystack.includes('infrastructure') || haystack.includes('cloud') || haystack.includes('system admin')) {
    return <Server className="w-3.5 h-3.5 text-purple-600" />;
  }
  if (haystack.includes('desktop') || haystack.includes('hardware') || haystack.includes('computer') || haystack.includes('workstation')) {
    return <Monitor className="w-3.5 h-3.5 text-purple-600" />;
  }
  if (haystack.includes('support')) {
    return <Headset className="w-3.5 h-3.5 text-purple-600" />;
  }
  return <Briefcase className="w-3.5 h-3.5 text-purple-600" />;
}

interface JobTitleMarqueeProps {
  title: string;
  isActive: boolean;
  isPaused: boolean;
  onHoverChange: (paused: boolean) => void;
}

const JobTitleMarquee: React.FC<JobTitleMarqueeProps> = ({
  title,
  isActive,
  isPaused,
  onHoverChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLHeadingElement | null>(null);
  const [shiftPx, setShiftPx] = useState<number>(14);

  useEffect(() => {
    const updateShift = () => {
      const container = containerRef.current;
      const text = textRef.current;
      if (!container || !text) return;

      const overflow = text.scrollWidth - container.clientWidth;
      if (overflow > 2) {
        // Scroll smoothly to reveal the full end of long titles
        setShiftPx(-(overflow + 8));
      } else {
        // Gentle horizontal glide within available title width without clipping
        const spare = Math.max(0, container.clientWidth - text.scrollWidth);
        setShiftPx(Math.min(18, Math.max(6, Math.floor(spare * 0.4))));
      }
    };

    updateShift();
    window.addEventListener('resize', updateShift);
    return () => window.removeEventListener('resize', updateShift);
  }, [title]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      title={title}
      className="flex-1 min-w-0 overflow-hidden cursor-default"
    >
      <h5
        ref={textRef}
        style={
          {
            '--marquee-shift': `${shiftPx}px`,
            animationName: isActive ? 'ingageJobTitleMarquee' : 'none',
            animationDuration: '2s',
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationPlayState: isPaused ? 'paused' : 'running',
          } as React.CSSProperties
        }
        className="text-xs font-bold text-slate-900 whitespace-nowrap inline-block will-change-transform"
      >
        {title}
      </h5>
    </div>
  );
};

export const LessonCompletionJobModal: React.FC<LessonCompletionJobModalProps> = ({
  isOpen,
  celebrationData,
  onClose,
  onContinueLearning,
  onViewCertificate,
  onNavigate,
}) => {
  const [activeTitleIdx, setActiveTitleIdx] = useState(0);
  const [isTitleHovered, setIsTitleHovered] = useState(false);

  const eligibleCount = celebrationData?.eligibleJobs?.length || 0;

  // Automatically advance the active marquee to the next job title every 2 seconds
  useEffect(() => {
    if (!isOpen || eligibleCount <= 1 || isTitleHovered) return;

    const timer = setInterval(() => {
      setActiveTitleIdx((prev) => (prev + 1) % eligibleCount);
    }, 2000);

    return () => clearInterval(timer);
  }, [isOpen, eligibleCount, isTitleHovered]);

  // Reset marquee index when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTitleIdx(0);
      setIsTitleHovered(false);
    }
  }, [isOpen]);

  if (!isOpen || !celebrationData) return null;

  const {
    isCourseCompleted,
    progressPercentage,
    completedCount = 0,
    totalCount = 0,
    completedRequiredCount = 0,
    totalRequiredCount = 0,
    completedModulesCount,
    totalModulesCount,
    courseTitle,
    moduleTitle,
    completedLessonTitle,
    eligibleJobs = [],
  } = celebrationData;

  const resolvedModuleName = moduleTitle || courseTitle || completedLessonTitle || 'Module';

  const dynamicCalculatedPct =
    totalCount && totalCount > 0
      ? Math.min(100, Math.round(((completedCount || 0) / totalCount) * 100))
      : 0;
  const pct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        progressPercentage !== undefined && progressPercentage !== null
          ? progressPercentage
          : dynamicCalculatedPct
      )
    )
  );

  // If 100% completed, render the special Celebratory Final Course Completion Popup
  if (isCourseCompleted || pct >= 100) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-300">
        <div className="relative w-full max-w-xl bg-white border border-slate-100 rounded-3xl shadow-2xl overflow-hidden my-6 text-center animate-in zoom-in-95 duration-300">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* 3D Celebration Banner with Graduation Cap & Confetti */}
          <div className="relative w-full h-56 sm:h-64 bg-gradient-to-b from-indigo-950 via-slate-900 to-indigo-900 flex items-center justify-center overflow-hidden">
            <img
              src="/assets/celebration/course_completion_3d.jpg"
              alt="Course Completion Celebration"
              className="w-full h-full object-cover object-center"
              onError={(e) => {
                // Fallback if image path fails
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            {/* Subtle glow overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-black/20" />
            
            {/* 100% Completed Badge */}
            <div className="absolute bottom-3 px-4 py-1.5 rounded-full bg-emerald-500 text-white font-black text-xs shadow-lg flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>100% COURSE COMPLETED</span>
            </div>
          </div>

          {/* Content Body */}
          <div className="p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 uppercase">
                CONGRATULATIONS!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                Congratulations! You have successfully completed <strong className="text-slate-900">{resolvedModuleName}</strong> and the entire course!
              </p>
              {courseTitle && courseTitle !== resolvedModuleName && (
                <p className="text-xs text-indigo-700 font-bold mt-1">
                  {courseTitle}
                </p>
              )}
            </div>

            {/* Related Eligible Jobs Section */}
            <div className="text-left bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-indigo-600" />
                  <span>Related Eligible Jobs:</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                  {eligibleJobs.length} Positions Qualified
                </span>
              </div>

              {eligibleJobs.length > 0 ? (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {eligibleJobs.map((job) => {
                    const jId = job.id || job._id || '';
                    return (
                      <div
                        key={jId}
                        className="p-3 rounded-xl bg-white border border-slate-200/90 hover:border-indigo-300 transition-all shadow-2xs flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {job.title}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                              Eligible (100%)
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5 truncate">
                            <span>{job.company}</span>
                            {job.minSalary && (
                              <>
                                <span>•</span>
                                <span className="text-emerald-700 font-bold">{job.minSalary}</span>
                              </>
                            )}
                          </p>
                        </div>
                        {job.applicationLink && job.applicationLink !== '#' ? (
                          <a
                            href={job.applicationLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition flex items-center gap-1"
                          >
                            <span>Apply</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="shrink-0 px-2 py-1 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                            Eligible
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  All course-related career opportunities are now unlocked!
                </p>
              )}
            </div>

            {/* Action Buttons Matching Reference Image */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (eligibleJobs.length > 0 && eligibleJobs[0].applicationLink) {
                    window.open(eligibleJobs[0].applicationLink, '_blank');
                  } else if (onNavigate) {
                    onNavigate('/opportunities');
                  }
                }}
                className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <span>Apply for Jobs</span>
                <span>🚀</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onViewCertificate) {
                    onViewCertificate();
                  } else if (onNavigate) {
                    onNavigate('/my-learning');
                  } else {
                    onClose();
                  }
                }}
                className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-sm border-2 border-slate-300/90 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Award className="w-4 h-4 text-amber-500" />
                <span>View Certificate</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Compact Lesson Completion Popup (Below 100%)
  const remainingPct = Math.max(0, 100 - pct);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/55 backdrop-blur-xs overflow-hidden animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-completed-heading"
    >
      {/* Scoped keyframes for smooth 2s job title horizontal marquee */}
      <style>{`
        @keyframes ingageJobTitleMarquee {
          0% { transform: translateX(0px); }
          45% { transform: translateX(var(--marquee-shift, 12px)); }
          100% { transform: translateX(0px); }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[94%] sm:w-[86%] md:w-[500px] max-w-[500px] h-auto max-h-[88dvh] md:max-h-[min(520px,90dvh)] bg-white border border-slate-200/90 rounded-[16px] shadow-[0_20px_50px_rgba(15,23,42,0.18)] overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col"
      >
        {/* 1. Compact Header with Celebration GIF */}
        <div className="shrink-0 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/70 px-4 pt-3 pb-2.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white border border-purple-200/80 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/assets/celebration/lesson_completed.gif"
                alt="Module Completed Celebration"
                className="w-10 h-10 object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('lesson_completed_badge')) {
                    target.src = '/assets/celebration/lesson_completed_badge.png';
                  } else {
                    target.src = INGAGE_LOGO_DATA_URI;
                  }
                }}
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  id="lesson-completed-heading"
                  className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-tight"
                >
                  Module Completed!
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  All Required Lessons Done
                </span>
              </div>
              <p className="text-xs text-indigo-700 font-bold truncate mt-0.5">
                {resolvedModuleName}
              </p>
              <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                Congratulations! You have successfully completed this module.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full border border-slate-200/70 bg-white hover:bg-slate-50 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body (Progress fixed at top, only Career Opportunities list scrolls) */}
        <div className="flex-1 min-h-0 flex flex-col px-4 py-2.5 gap-2 overflow-hidden">
          {/* 2. Course Progress Section */}
          <div className="shrink-0 bg-white border border-slate-200/80 rounded-xl px-3 py-2 shadow-[0_1px_6px_rgba(15,23,42,0.03)] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span>
                  Overall Course Progress
                  {totalModulesCount && totalModulesCount > 1
                    ? ` (${completedModulesCount ?? 1}/${totalModulesCount} Modules)`
                    : ''}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 font-bold text-[11px] tabular-nums">
                {pct}%
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-600 via-blue-500 to-emerald-500 transition-all duration-500 ease-out"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
              <span>
                {totalRequiredCount > 0
                  ? `${completedRequiredCount} of ${totalRequiredCount} required lessons done in this module`
                  : `${completedCount} of ${totalCount} activities done`}
              </span>
              <span>{remainingPct}% remaining in course</span>
            </div>
          </div>

          {/* 3. Eligible Career Opportunities Section (Only list scrolls if needed) */}
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            <div className="shrink-0 flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Eligible Career Opportunities ({eligibleJobs.length})</span>
              </h4>
              <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full shrink-0">
                Applications unlock at 100%
              </span>
            </div>

            {eligibleJobs.length > 0 ? (
              <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden space-y-1 pr-0.5">
                {eligibleJobs.map((job, idx) => {
                  const jobId = job.id || job._id || `${job.title}-${idx}`;
                  const salaryText = job.minSalary
                    ? `${job.minSalary}${job.maxSalary ? ` - ${job.maxSalary}` : ''}`
                    : '';

                  return (
                    <div
                      key={jobId}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-indigo-200 transition-colors flex items-center justify-between gap-2 min-w-0"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5 leading-tight">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-purple-50 border border-purple-200/70 flex items-center justify-center shrink-0">
                            {renderJobRoleIcon(job.title, job.requiredSkills)}
                          </span>
                          <JobTitleMarquee
                            title={job.title}
                            isActive={activeTitleIdx === idx}
                            isPaused={isTitleHovered}
                            onHoverChange={setIsTitleHovered}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] text-slate-500 min-w-0">
                          <span className="inline-flex items-center gap-1 truncate max-w-[155px]">
                            <Building2 className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                            <span className="truncate">{job.company}</span>
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                            <MapPin className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                            <span className="truncate">{job.location}</span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-1.5 text-[10px]">
                          {salaryText && (
                            <span className="font-semibold text-emerald-700">{salaryText}</span>
                          )}
                          {salaryText && job.employmentType && (
                            <span className="text-slate-300">•</span>
                          )}
                          {job.employmentType && (
                            <span className="text-slate-500">{job.employmentType}</span>
                          )}
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold inline-flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Eligible ({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-3 py-2.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
                <p className="text-xs font-medium text-slate-600">
                  Keep learning to unlock matching career opportunities.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 4. Compact Footer */}
        <div className="shrink-0 px-4 pb-3 pt-1 bg-white">
          <button
            type="button"
            onClick={onContinueLearning}
            className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-xs shadow-xs transition-all flex items-center justify-center cursor-pointer active:scale-[0.99]"
          >
            Continue Learning →
          </button>
        </div>
      </div>
    </div>
  );
};
