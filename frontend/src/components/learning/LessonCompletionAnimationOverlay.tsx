import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, CheckCircle2, Award } from 'lucide-react';

interface LessonCompletionAnimationOverlayProps {
  isVisible: boolean;
  mode?: 'LESSON' | 'FINAL_100';
  lessonTitle?: string;
  durationMs?: number; // fallback duration for GIF mode (defaults to 1800ms)
  onAnimationComplete: () => void;
}

const LESSON_VIDEO_SOURCES = [
  '/tick-pop-up.mp4',
  '/assets/celebration/lesson_completed.mp4',
  '/assets/celebration/Screen%20Recording%202026-12-01%20105304.mp4',
];

const FINAL_GIF_SOURCES = [
  '/course-completion-100.gif',
  '/assets/celebration/course_completed.gif',
  '/assets/celebration/course_completion_100.gif',
  '/assets/celebration/course_completion_3d.jpg',
];

export const LessonCompletionAnimationOverlay: React.FC<LessonCompletionAnimationOverlayProps> = ({
  isVisible,
  mode = 'LESSON',
  lessonTitle,
  durationMs = 1800,
  onAnimationComplete,
}) => {
  const isFinal100 = mode === 'FINAL_100';

  const [videoIdx, setVideoIdx] = useState(0);
  const [useGifFallback, setUseGifFallback] = useState(false);
  const [gifIdx, setGifIdx] = useState(0);
  const [imgError, setImgError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasCompletedRef = useRef(false);

  const finishOnce = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onAnimationComplete();
  }, [onAnimationComplete]);

  // Reset state whenever visibility or mode changes
  useEffect(() => {
    if (!isVisible) {
      hasCompletedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    hasCompletedRef.current = false;
    setVideoIdx(0);
    setUseGifFallback(isFinal100);
    setGifIdx(0);
    setImgError(false);

    // For 100% course completion GIF, run for durationMs; for module MP4 video, set a safety fallback timeout
    // in case onEnded doesn't fire (e.g. slow load or blocked autoplay).
    const initialTimeoutMs = isFinal100 ? Math.max(durationMs, 2200) : 4500;
    timerRef.current = setTimeout(() => {
      finishOnce();
    }, initialTimeoutMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isVisible, isFinal100, durationMs, finishOnce]);

  // Trigger video playback reliably when mounted (module completion MP4)
  useEffect(() => {
    if (!isVisible || isFinal100 || useGifFallback) return;
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If autoplay fails unexpectedly, ensure fallback timer advances smoothly
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            finishOnce();
          }, 2000);
        });
      }
    }
  }, [isVisible, isFinal100, useGifFallback, videoIdx, finishOnce]);

  if (!isVisible) return null;

  const handleVideoLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    // Update safety fallback timer to match actual video duration + slight buffer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      finishOnce();
    }, Math.ceil(vid.duration * 1000) + 600);
  };

  const handleVideoError = () => {
    if (videoIdx + 1 < LESSON_VIDEO_SOURCES.length) {
      setVideoIdx((prev) => prev + 1);
    } else {
      // Fallback to GIF / icon if video cannot be played
      setUseGifFallback(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        finishOnce();
      }, durationMs);
    }
  };

  const handleImgError = () => {
    if (isFinal100 && gifIdx + 1 < FINAL_GIF_SOURCES.length) {
      setGifIdx((prev) => prev + 1);
    } else {
      setImgError(true);
    }
  };

  const activeGifSrc = isFinal100
    ? FINAL_GIF_SOURCES[gifIdx]
    : '/assets/celebration/lesson_completed.gif';

  return (
    <div
      onClick={finishOnce}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px] cursor-pointer select-none transition-opacity duration-200 animate-in fade-in"
      aria-label="Module Completion Celebration"
      role="dialog"
    >
      {/* Centered Compact Celebration Card (animation only, no extra text) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex items-center justify-center p-1.5 rounded-3xl bg-white shadow-2xl transform transition-all animate-in zoom-in-75 duration-300"
      >
        {/* Subtle Ambient Radial Glow */}
        <div
          className={`absolute -inset-1.5 rounded-3xl blur-lg opacity-55 pointer-events-none ${
            isFinal100
              ? 'bg-gradient-to-tr from-amber-400 via-purple-500 to-indigo-500'
              : 'bg-gradient-to-tr from-indigo-400 via-purple-400 to-emerald-300'
          }`}
        />

        {/* Video or GIF Frame */}
        {!isFinal100 && !useGifFallback ? (
          <div className="relative w-[150px] h-[158px] flex items-center justify-center overflow-hidden rounded-2xl bg-white">
            <video
              ref={videoRef}
              key={LESSON_VIDEO_SOURCES[videoIdx]}
              src={LESSON_VIDEO_SOURCES[videoIdx]}
              autoPlay
              muted
              playsInline
              preload="auto"
              onLoadedMetadata={handleVideoLoadedMetadata}
              onEnded={finishOnce}
              onError={handleVideoError}
              className="w-full h-full object-contain rounded-2xl pointer-events-none select-none"
            />
          </div>
        ) : (
          <div className="relative w-[110px] h-[110px] flex items-center justify-center overflow-hidden rounded-2xl bg-white">
            {!imgError ? (
              <img
                src={activeGifSrc}
                alt={isFinal100 ? 'Course Completed' : 'Module Completed'}
                width={110}
                height={110}
                className="w-[110px] h-[110px] object-contain select-none pointer-events-none"
                onError={handleImgError}
              />
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg animate-bounce ${
                    isFinal100
                      ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-white'
                      : 'bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white'
                  }`}
                >
                  {isFinal100 ? (
                    <Award className="w-8 h-8" />
                  ) : (
                    <CheckCircle2 className="w-8 h-8" />
                  )}
                </div>
                <Sparkles className="w-4 h-4 text-amber-400 absolute top-2 right-2 animate-spin" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
