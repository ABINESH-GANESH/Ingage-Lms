import React from 'react';
import {
  X,
  CheckCircle2,
  Award,
  Briefcase,
  ExternalLink,
  Lock,
  ArrowRight,
  Trophy,
} from 'lucide-react';
import { LessonCelebrationPayload } from '../../api/courseJobApi';

interface LessonCompletionJobModalProps {
  isOpen: boolean;
  celebrationData: LessonCelebrationPayload | null;
  onClose: () => void;
  onContinueLearning: () => void;
  onViewCertificate?: () => void;
  onNavigate?: (path: string) => void;
}

export const LessonCompletionJobModal: React.FC<LessonCompletionJobModalProps> = ({
  isOpen,
  celebrationData,
  onClose,
  onContinueLearning,
  onViewCertificate,
  onNavigate,
}) => {
  if (!isOpen || !celebrationData) return null;

  const {
    isCourseCompleted,
    progressPercentage,
    completedModulesCount,
    totalModulesCount,
    courseTitle,
    moduleTitle,
    completedLessonTitle,
    eligibleJobs = [],
    allCourseJobs = [],
  } = celebrationData;

  const resolvedModuleName = moduleTitle || completedLessonTitle || 'Module';
  const resolvedCourseName = courseTitle || resolvedModuleName;

  const totalMods = Math.max(1, Number(totalModulesCount) || 1);
  const doneMods = Math.min(
    totalMods,
    Math.max(
      0,
      Number(completedModulesCount) || (isCourseCompleted ? totalMods : 1)
    )
  );
  const moduleRatioPct = Math.min(100, Math.round((doneMods / totalMods) * 100));
  const pct = isCourseCompleted
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          totalModulesCount && totalModulesCount > 0
            ? moduleRatioPct
            : Math.round(Number(progressPercentage) || 0)
        )
      );

  const isFullyCompleted = Boolean(isCourseCompleted || pct >= 100);

  // Show all admin-integrated jobs with the student's current module-based eligibility percentage
  const displayJobs: Array<{
    id?: string;
    _id?: string;
    title: string;
    company?: string;
    location?: string;
    applicationLink?: string;
  }> =
    Array.isArray(allCourseJobs) && allCourseJobs.length > 0
      ? allCourseJobs
      : eligibleJobs;

  const handleApplyJob = (applicationLink?: string) => {
    if (applicationLink && applicationLink !== '#') {
      window.open(applicationLink, '_blank', 'noopener,noreferrer');
    } else if (onNavigate) {
      onClose();
      onNavigate('/careers');
    }
  };

  // =========================================================================
  // 1. COURSE COMPLETED (100% ELIGIBLE -> SHOW APPLY BUTTON)
  // =========================================================================
  if (isFullyCompleted) {
    const primaryLink = displayJobs.find(
      (j) => j.applicationLink && j.applicationLink !== '#'
    )?.applicationLink;

    return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md bg-white rounded-[24px] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Navy Header */}
          <div className="bg-[#071E3E] px-6 pt-7 pb-6 text-center text-white">
            <div className="w-12 h-12 rounded-full bg-[#8CC63F] text-white mx-auto flex items-center justify-center shadow-md mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold tracking-tight !text-white">Course completed!</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              You completed this lesson and finished{' '}
              <span className="font-semibold text-white">{resolvedCourseName}</span>
            </p>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 space-y-5">
            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#071E3E] font-bold">100%</span>
                <span className="text-slate-500">
                  {totalMods} of {totalMods} modules • 100%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full w-full rounded-full bg-[#8CC63F]" />
              </div>
            </div>

            {/* Eligible Jobs Section */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[#071E3E]">
                You are now eligible to apply!
              </h3>

              {displayJobs.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {displayJobs.map((job, idx) => {
                    const jId = job.id || job._id || `job-${idx}`;
                    return (
                      <div
                        key={jId}
                        className="p-3.5 rounded-xl border border-[#8CC63F] bg-[#8CC63F]/8 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#8CC63F]/20 text-[#4D7A12] flex items-center justify-center shrink-0">
                            <Briefcase className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs sm:text-sm font-bold text-[#071E3E] truncate">
                              {job.title}
                            </h4>
                            <p className="text-[11px] text-slate-600 truncate">
                              {job.company}
                              {job.location ? ` • ${job.location}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#8CC63F] text-white text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>100% eligible</span>
                          </span>
                          {job.applicationLink && job.applicationLink !== '#' && (
                            <button
                              type="button"
                              onClick={() => handleApplyJob(job.applicationLink)}
                              title={`Apply for ${job.title}`}
                              className="p-1.5 rounded-lg bg-[#071E3E] hover:bg-[#0C2D59] text-white transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl border border-[#8CC63F] bg-[#8CC63F]/8 text-xs text-slate-700 text-center">
                  All course career opportunities are now 100% unlocked!
                </div>
              )}
            </div>

            {/* Certificate Unlocked Pill */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (onViewCertificate) {
                    onViewCertificate();
                  } else if (onNavigate) {
                    onClose();
                    onNavigate('/my-learning');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#071E3E] transition-colors cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-[#78AD30]" />
                <span>Certificate Unlocked!</span>
              </button>
            </div>

            {/* Footer Actions (Apply button shown ONLY at 100% eligibility) */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleApplyJob(primaryLink)}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#8CC63F] hover:bg-[#7BB332] text-white text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Apply now</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. MODULE COMPLETED (< 100% -> SHOW PROGRESSIVE % ELIGIBILITY, NO APPLY BUTTON)
  // =========================================================================
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-[24px] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Navy Header */}
        <div className="bg-[#071E3E] px-6 pt-7 pb-6 text-center text-white">
          <div className="w-12 h-12 rounded-full bg-[#8CC63F] text-white mx-auto flex items-center justify-center shadow-md mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight !text-white">Module completed!</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            You successfully completed{' '}
            <span className="font-semibold text-white">{resolvedModuleName}</span>
          </p>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Course Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#071E3E] font-bold">{pct}%</span>
              <span className="text-slate-500">
                {doneMods} of {totalMods} modules
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8CC63F] transition-all duration-500"
                style={{ width: `${Math.max(pct, 6)}%` }}
              />
            </div>
          </div>

          {/* Jobs Eligibility Progress Section */}
          <div className="space-y-2.5">
            <div>
              <h3 className="text-sm font-bold text-[#071E3E]">
                You are becoming eligible for these jobs
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Based on {doneMods} of {totalMods} modules completed in{' '}
                <span className="font-medium text-slate-700">{resolvedCourseName}</span>
              </p>
            </div>

            {displayJobs.length > 0 ? (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                {displayJobs.map((job, idx) => {
                  const jId = job.id || job._id || `job-${idx}`;
                  return (
                    <div
                      key={jId}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#071E3E] truncate">
                          {job.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {job.company}
                        </p>
                        {job.location && (
                          <p className="text-[11px] text-slate-400 truncate">
                            {job.location}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#06B6D4] text-white text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{pct}% eligible</span>
                        </span>
                        <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#8CC63F]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600 text-center">
                Keep completing modules to unlock job opportunities for this course.
              </div>
            )}

            {/* Locked Apply Notice (No Apply button until 100%) */}
            <div className="w-full py-2 px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-medium flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Complete all modules to unlock Apply</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onContinueLearning}
              className="flex-1 py-2.5 px-4 rounded-full bg-[#8CC63F] hover:bg-[#7BB332] text-white text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
