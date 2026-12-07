import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Star, X } from 'lucide-react';
import { INGAGE_LOGO_DATA_URI, INGAGE_LOGO_URL } from '../../assets/logo';

export const LESSON_COMPLETION_TOAST_EVENT = 'ingage:lesson-completion-toast';

export interface LessonCompletionToastPayload {
  activityId: string;
  lessonTitle: string;
  awardedXp?: number;
  isFirstCompletion?: boolean;
}

interface ActiveToastItem extends LessonCompletionToastPayload {
  instanceId: number;
  awardedXp: number;
}

/**
 * Emit a platform-wide lesson completion notification for a newly completed lesson.
 * Duplicate or non-first-time completions are filtered out so XP and toasts never double-fire.
 */
export function emitLessonCompletionToast(payload: LessonCompletionToastPayload) {
  if (typeof window === 'undefined') return;
  if (!payload?.activityId || !payload?.lessonTitle) return;
  if (payload.isFirstCompletion === false) return;

  window.dispatchEvent(
    new CustomEvent<LessonCompletionToastPayload>(LESSON_COMPLETION_TOAST_EVENT, {
      detail: payload,
    })
  );
}

interface SlimLessonCompletionToastProps {
  toast: ActiveToastItem;
  isExiting: boolean;
  onDismiss: () => void;
}

export const SlimLessonCompletionToast: React.FC<SlimLessonCompletionToastProps> = ({
  toast,
  isExiting,
  onDismiss,
}) => {
  const targetXp = Math.max(0, Math.round(Number(toast.awardedXp) || 0));
  const hasXpReward = targetXp > 0;

  const [displayXp, setDisplayXp] = useState<number>(0);
  const [xpCountComplete, setXpCountComplete] = useState<boolean>(false);
  const [hasEntered, setHasEntered] = useState<boolean>(false);

  // Smooth entrance trigger on mount / new toast instance
  useEffect(() => {
    setHasEntered(false);
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setHasEntered(true);
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [toast.instanceId]);

  // Smooth XP count-up from 0 -> targetXp over ~700ms
  useEffect(() => {
    setDisplayXp(0);
    setXpCountComplete(false);
    if (!hasXpReward) return;

    const durationMs = 700;
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic for natural deceleration onto final XP number
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayXp(Math.round(targetXp * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        setDisplayXp(targetXp);
        setXpCountComplete(true);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [toast.instanceId, targetXp, hasXpReward]);

  const wrapperTransform = isExiting
    ? 'translate-y-[12px] opacity-0 duration-[250ms] ease-in'
    : hasEntered
    ? 'translate-y-0 opacity-100 duration-[350ms] ease-out'
    : 'translate-y-[20px] opacity-0 duration-[350ms] ease-out';

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 z-[45] w-[calc(100vw-24px)] sm:w-[460px] md:w-[500px] lg:w-[520px] max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-32px)] pointer-events-none"
      style={{
        fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div
        role="status"
        aria-live="polite"
        aria-label={`Lesson Completed: ${toast.lessonTitle}`}
        className={`pointer-events-auto w-full bg-[#FFFFFF] border border-[#E5E7EB] border-t-[3px] border-t-[#8DB600] rounded-[14px] overflow-hidden shadow-[0_8px_24px_rgba(20,59,125,0.10),0_1px_4px_rgba(32,33,36,0.05)] transition-all transform ${wrapperTransform}`}
      >
        {/* Main Horizontal Content Row */}
        <div className="px-4 py-3.5 flex items-start sm:items-center gap-3.5 relative">
          {/* A. Left Section – InGage Logo Container */}
          <div
            className={`w-[62px] h-[46px] px-1.5 rounded-[12px] bg-[#F4F9E6]/70 border border-[#8DB600]/30 flex items-center justify-center shrink-0 transition-transform duration-300 ease-out ${
              hasEntered ? 'scale-100' : 'scale-90'
            }`}
          >
            <img
              src={INGAGE_LOGO_URL}
              alt="InGage EduTech"
              className="w-full h-8 object-contain select-none pointer-events-none"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('ingage-logo-white-bg')) {
                  target.src = '/ingage-logo-white-bg.png';
                } else {
                  target.src = INGAGE_LOGO_DATA_URI;
                }
              }}
            />
          </div>

          {/* B. Center Section – Lesson Information */}
          <div className="flex-1 min-w-0 pr-5 sm:pr-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-[#143B7D] leading-none">
              LESSON COMPLETED
            </span>
            <h4 className="text-[14px] sm:text-[15px] font-medium text-[#202124] leading-[1.35] mt-1 break-words line-clamp-2">
              {toast.lessonTitle}
            </h4>
            <p className="text-[12px] font-normal text-[#777777] leading-[1.4] mt-0.5">
              Great work! You&apos;ve successfully completed this lesson.
            </p>
          </div>

          {/* C. Right Section – XP Reward (Only shown when XP > 0) */}
          {hasXpReward && (
            <>
              <div className="hidden sm:block w-px self-stretch bg-[#EAEAEA] my-0.5 shrink-0" />
              <div className="shrink-0 flex flex-col items-end sm:items-center justify-center pl-1 sm:pl-2 pr-6 sm:pr-7 min-w-[78px]">
                <div
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md transition-colors duration-300 ${
                    xpCountComplete ? 'bg-[#F4F9E6]' : 'bg-transparent'
                  }`}
                >
                  <Star
                    className="w-4 h-4 text-[#8DB600] fill-[#8DB600] shrink-0"
                    strokeWidth={1.8}
                  />
                  <span className="text-[15px] font-semibold text-[#143B7D] tabular-nums whitespace-nowrap">
                    +{displayXp} XP
                  </span>
                </div>
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#777777] mt-0.5 whitespace-nowrap">
                  XP POINTS
                </span>
              </div>
            </>
          )}

          {/* Close Button */}
          <button
            type="button"
            onClick={onDismiss}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-[8px] flex items-center justify-center text-[#777777] hover:text-[#143B7D] hover:bg-[#F4F9E6] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8DB600]/30"
            aria-label="Dismiss lesson completion notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* D. Bottom Section – Motivational Message */}
        <div className="px-4 py-2 border-t border-[#EAEAEA] bg-[#FFFFFF] flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[#143B7D]/80">
            One more step towards your goal!
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
        </div>
      </div>
    </div>
  );
};

/**
 * Global non-blocking host mounted once at the application root so lesson completion
 * toasts stay visible across smooth transitions and never interrupt playback/navigation.
 */
export const LessonCompletionToastHost: React.FC = () => {
  const [activeToast, setActiveToast] = useState<ActiveToastItem | null>(null);
  const [isExiting, setIsExiting] = useState(false);

  const instanceCounterRef = useRef(0);
  const shownActivityIdsRef = useRef<Set<string>>(new Set());
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitCleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (exitCleanupTimerRef.current) {
      clearTimeout(exitCleanupTimerRef.current);
      exitCleanupTimerRef.current = null;
    }
  }, []);

  const triggerDismiss = useCallback(() => {
    clearTimers();
    setIsExiting(true);
    exitCleanupTimerRef.current = setTimeout(() => {
      setActiveToast(null);
      setIsExiting(false);
    }, 250);
  }, [clearTimers]);

  useEffect(() => {
    const handleToastEvent = (event: Event) => {
      const custom = event as CustomEvent<LessonCompletionToastPayload>;
      const detail = custom?.detail;
      if (!detail?.activityId || !detail?.lessonTitle) return;
      if (detail.isFirstCompletion === false) return;

      const actKey = String(detail.activityId).trim();
      if (!actKey || shownActivityIdsRef.current.has(actKey)) {
        return;
      }
      shownActivityIdsRef.current.add(actKey);

      clearTimers();
      setIsExiting(false);
      instanceCounterRef.current += 1;

      setActiveToast({
        activityId: actKey,
        lessonTitle: detail.lessonTitle.trim(),
        awardedXp: Math.max(0, Math.round(Number(detail.awardedXp) || 0)),
        isFirstCompletion: true,
        instanceId: instanceCounterRef.current,
      });

      // Auto-dismiss cleanly after 4.5 seconds (within requested 4–5s window)
      dismissTimerRef.current = setTimeout(() => {
        triggerDismiss();
      }, 4500);
    };

    window.addEventListener(LESSON_COMPLETION_TOAST_EVENT, handleToastEvent);
    return () => {
      window.removeEventListener(LESSON_COMPLETION_TOAST_EVENT, handleToastEvent);
      clearTimers();
    };
  }, [clearTimers, triggerDismiss]);

  if (!activeToast) return null;

  return (
    <SlimLessonCompletionToast
      key={activeToast.instanceId}
      toast={activeToast}
      isExiting={isExiting}
      onDismiss={triggerDismiss}
    />
  );
};
