import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  AlignJustify,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Hand,
  Home,
  Lock,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Type,
} from 'lucide-react';
import {
  ActivityCardDTO,
  ActivityDetailDTO,
  claimCompletionBadge,
  getActivityById,
  LEARNING_UPDATED_EVENT,
  notifyLearningUpdated,
  saveLessonActivityProgress,
  submitCheckQuiz,
  submitSurveyResponse,
} from '../api/learningWorkflowApi';
import { getAiSummary } from '../api/aiApi';
import { getAccessibleImageUrl } from '../api/authApi';
import { CertificateDto, getCourseCertificate } from '../api/certificateApi';
import { CertificateViewModal } from '../components/certificate/CertificateViewModal';
import { LessonCelebrationPayload } from '../api/courseJobApi';
import { LessonCompletionJobModal } from '../components/learning/LessonCompletionJobModal';
import { LessonCompletionAnimationOverlay } from '../components/learning/LessonCompletionAnimationOverlay';
import { emitLessonCompletionToast } from '../components/learning/SlimLessonCompletionToast';
import { VideoWithTranscript } from '../components/learning/VideoWithTranscript';
import { downloadCertificatePdfFromData } from '../utils/certificatePdfGenerator';
import { useAppSelector } from '../store/hooks';
import { useToast } from '../components/toast/useToast';
import { PencilFeedbackIcon } from './LearningPathPage';

interface ActivityPlayerPageProps {
  courseId: string;
  activityId: string;
  onNavigate: (path: string) => void;
  onAuthRequired?: (mode?: 'login' | 'signup') => void;
}

function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

// Sample quiz questions matching Image 4
const DEFAULT_SAMPLE_QUIZ_QUESTIONS = [
  {
    id: 'sample-q1',
    questionText: 'What is the process of forward diffusion?',
    options: [
      'Start with a clean image and add noise randomly',
      'Start with a noisy image and remove noise iteratively',
      'Start with a clean image and add noise iteratively',
      'Start with a noisy image and remove noise randomly',
    ],
    correctOptionIndex: 2,
  },
  {
    id: 'sample-q2',
    questionText: 'What is the name of the model family that draws inspiration from physics and thermodynamics?',
    options: [
      'Generative adversarial networks',
      'Diffusion models',
      'Autoregressive models',
      'Variational autoencoders',
    ],
    correctOptionIndex: 1,
  },
];

export const ActivityPlayerPage: React.FC<ActivityPlayerPageProps> = ({
  courseId,
  activityId,
  onNavigate,
  onAuthRequired,
}) => {
  const { user, isAuthenticated } = useAppSelector((s) => s.auth);
  const { showToast } = useToast();
  const [activity, setActivity] = useState<ActivityDetailDTO | null>(null);
  const [courseActivities, setCourseActivities] = useState<ActivityCardDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [lockState, setLockState] = useState<{
    locked: boolean;
    requiresEnrollment?: boolean;
    message: string;
    missingRequiredActivities?: Array<{ id: string; title: string; type: string }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // LESSON state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedSecRef = useRef<number>(0);
  const maxWatchedRef = useRef<number>(0);
  const [currentSec, setCurrentSec] = useState(0);
  const [maxWatchedSec, setMaxWatchedSec] = useState(0);
  const [videoDurationSec, setVideoDurationSec] = useState(0);
  const [docProgressPct, setDocProgressPct] = useState(0);
  const docViewerRef = useRef<HTMLDivElement | null>(null);
  const [savingProgress, setSavingProgress] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [lessonNotice, setLessonNotice] = useState<string | null>(null);

  // Module Completion Celebration Popup State (shown once per completed module, never per individual lesson)
  const [celebrationModalData, setCelebrationModalData] = useState<LessonCelebrationPayload | null>(null);
  const [isCelebrationModalOpen, setIsCelebrationModalOpen] = useState(false);
  const [celebratedModuleIds, setCelebratedModuleIds] = useState<Set<string>>(new Set());

  // Pre-popup GIF Animation State (Plays short animation first only when an entire module completes)
  const [isCompletionAnimationPlaying, setIsCompletionAnimationPlaying] = useState(false);
  const [completionAnimationMode, setCompletionAnimationMode] = useState<'LESSON' | 'FINAL_100'>('LESSON');

  const handleTriggerCompletionSequence = useCallback(
    (payload: LessonCelebrationPayload | null, moduleId?: string) => {
      if (!payload || !payload.moduleJustCompleted) return;
      const targetModuleId = String(moduleId || payload.moduleId || payload.courseId || '');
      if (targetModuleId && celebratedModuleIds.has(targetModuleId)) {
        return;
      }
      if (targetModuleId) {
        setCelebratedModuleIds((prev) => new Set(prev).add(targetModuleId));
      }
      setCelebrationModalData(payload);

      const is100 = Boolean(payload.isCourseCompleted || (payload.progressPercentage || 0) >= 100);
      setCompletionAnimationMode(is100 ? 'FINAL_100' : 'LESSON');

      setIsCelebrationModalOpen(false);
      setIsCompletionAnimationPlaying(true);
    },
    [celebratedModuleIds]
  );

  const handleFinishCompletionAnimation = useCallback(() => {
    setIsCompletionAnimationPlaying(false);
    setIsCelebrationModalOpen(true);
  }, []);

  // Anti-Download, Dynamic Forensic Watermark & Anti-Screen-Record State
  const [watermarkPos, setWatermarkPos] = useState({ top: '12%', left: '8%' });
  const [watermarkTime, setWatermarkTime] = useState('');
  const [isScreenShieldActive, setIsScreenShieldActive] = useState(false);
  const [screenShieldReason, setScreenShieldReason] = useState<string | null>(null);

  // Floating Watermark Timer (moves across quadrants to deter screen recording)
  useEffect(() => {
    const positions = [
      { top: '10%', left: '8%' },
      { top: '10%', left: '50%' },
      { top: '65%', left: '50%' },
      { top: '65%', left: '8%' },
      { top: '38%', left: '26%' },
    ];
    let idx = 0;
    const updateTime = () => {
      const now = new Date();
      setWatermarkTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();

    const timer = setInterval(() => {
      idx = (idx + 1) % positions.length;
      setWatermarkPos(positions[idx]);
      updateTime();
    }, 6000);

    return () => clearInterval(timer);
  }, []);

  // Screen-Capture, Window Blur & DevTools Interception Shield
  useEffect(() => {
    // 1. Right-Click Prevention on protected video container
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.protected-video-player')) {
        e.preventDefault();
        return false;
      }
    };

    // 2. Tab Visibility Change (Tab switched or minimized)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
        setIsScreenShieldActive(true);
        setScreenShieldReason('Tab switched. Video playback paused to protect course content.');
      }
    };

    // 3. Window Blur (Opening Snipping Tool, OBS, or another app)
    const handleWindowBlur = () => {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setIsScreenShieldActive(true);
      setScreenShieldReason('Active window lost focus or screen recording tool detected.');
    };

    // 4. Window Focus
    const handleWindowFocus = () => {
      // Auto dismiss shield when learner returns
      setIsScreenShieldActive(false);
    };

    // 5. Screenshot & Snipping Tool Shortcut Blocker
    const handleKeyDown = (e: KeyboardEvent) => {
      // PrintScreen Key
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        if (videoRef.current) videoRef.current.pause();
        setIsScreenShieldActive(true);
        setScreenShieldReason('Screen capture is restricted on this video lesson.');
      }
      // Windows Snipping (Win+Shift+S) / Mac (Cmd+Shift+3/4/5)
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        (e.key === 'S' || e.key === 's' || e.key === '3' || e.key === '4' || e.key === '5')
      ) {
        e.preventDefault();
        if (videoRef.current) videoRef.current.pause();
        setIsScreenShieldActive(true);
        setScreenShieldReason('Screen recording and snipping shortcuts are disabled.');
      }
      // DevTools & Save Shortcuts (F12, Ctrl+Shift+I, Ctrl+S)
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j')) ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'U' || e.key === 'u' || e.key === 'S' || e.key === 's'))
      ) {
        const target = e.target as HTMLElement | null;
        if (target?.closest('.protected-video-player')) {
          e.preventDefault();
        }
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // PDF viewer state
  const [pdfZoom, setPdfZoom] = useState(36);
  const pdfIframeRef = useRef<HTMLIFrameElement | null>(null);

  // CHECK (Quiz) state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<Awaited<ReturnType<typeof submitCheckQuiz>> | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);

  // COMPLETION (Badge Claim) state
  const [claimingBadge, setClaimingBadge] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [fullCertificate, setFullCertificate] = useState<CertificateDto | null>(null);

  // SURVEY state
  const [surveyRating, setSurveyRating] = useState<number>(5);
  const [surveyChoice, setSurveyChoice] = useState<string>('Very clear');
  const [surveyComment, setSurveyComment] = useState<string>('');
  const [submittingSurvey, setSubmittingSurvey] = useState(false);
  const [surveySubmitted, setSurveySubmitted] = useState(false);

  const pathSlug =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('path') || undefined
      : undefined;

  const buildActivityUrl = (targetActId: string) => {
    const base = `/courses/${activity?.course?.slug || courseId}/activities/${targetActId}`;
    return pathSlug ? `${base}?path=${encodeURIComponent(pathSlug)}` : base;
  };

  const courseOverviewUrl = `/courses/${activity?.course?.slug || courseId}/learn${
    pathSlug ? `?path=${encodeURIComponent(pathSlug)}` : ''
  }`;

  const fetchActivity = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setLockState(null);
        setError(null);
        setQuizResult(null);
        setSelectedAnswers({});
        setQuizError(null);
        setClaimError(null);
        setLessonNotice(null);
        setAiSummary('');
      }

      const res = await getActivityById(activityId);
      setActivity(res.activity);
      setCourseActivities(res.courseActivities);

      const initialWatched = Number(res.activity?.watchedSeconds || 0);
      const initialDuration = Number(res.activity?.durationSeconds || 0);
      maxWatchedRef.current = initialWatched;
      lastSavedSecRef.current = Number(res.activity?.lastPositionSeconds || 0);
      if (!silent) {
        setMaxWatchedSec(initialWatched);
        setVideoDurationSec(initialDuration);
        setCurrentSec(Number(res.activity?.lastPositionSeconds || 0));
        setDocProgressPct(
          res.activity?.completed
            ? 100
            : res.activity?.status === 'IN_PROGRESS' || initialWatched > 0
            ? 50
            : 0
        );
      } else {
        setMaxWatchedSec((prev) => Math.max(prev, initialWatched));
        if (initialDuration > 0) {
          setVideoDurationSec(initialDuration);
        }
        if (res.activity?.completed) {
          setDocProgressPct(100);
        } else if (res.activity?.status === 'IN_PROGRESS' || initialWatched > 0) {
          setDocProgressPct((prev) => Math.max(prev, 50));
        }
      }

      if (res.activity?.type === 'SURVEY' && res.activity.existingResponse) {
        setSurveyRating(Number(res.activity.existingResponse.rating || 5));
        setSurveyChoice(res.activity.existingResponse.helpfulAspects || 'Very clear');
        setSurveyComment(res.activity.existingResponse.comment || '');
        setSurveySubmitted(true);
      } else {
        setSurveySubmitted(Boolean(res.activity?.completed && res.activity?.type === 'SURVEY'));
      }
    } catch (err: any) {
      if (!silent) {
        if (err?.response?.status === 403 && err?.response?.data?.locked) {
          setLockState({
            locked: true,
            requiresEnrollment: err.response.data.requiresEnrollment,
            message: err.response.data.message || 'This activity is locked.',
            missingRequiredActivities: err.response.data.missingRequiredActivities || [],
          });
        } else {
          setError(err?.response?.data?.message || 'Failed to load activity.');
        }
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [activityId]);

  useEffect(() => {
    fetchActivity(false);
    const handler = () => fetchActivity(true);
    window.addEventListener(LEARNING_UPDATED_EVENT, handler);
    return () => window.removeEventListener(LEARNING_UPDATED_EVENT, handler);
  }, [fetchActivity]);

  // Mark PPT / document lesson as 50% viewed after 12s reading when not yet completed
  useEffect(() => {
    if (!activity || activity.type !== 'LESSON' || activity.completed) return;
    const isDocs =
      activity.lessonFormat === 'pdf' ||
      activity.lessonFormat === 'notes' ||
      (Boolean(activity.documentUrl) && !activity.videoUrl) ||
      (!activity.videoUrl && activity.lessonFormat !== 'video');
    if (!isDocs) return;

    const timer = window.setTimeout(() => {
      setDocProgressPct((prev) => Math.max(prev, 50));
      if (isAuthenticated) {
        const halfDur = Math.max(30, Math.round((Number(activity.durationSeconds || 120)) * 0.5));
        void saveLessonActivityProgress(activity.id, {
          watchedSeconds: halfDur,
          lastPositionSeconds: halfDur,
          durationSeconds: Number(activity.durationSeconds || 120),
        }).catch(() => {});
      }
    }, 12000);

    return () => window.clearTimeout(timer);
  }, [activity, isAuthenticated]);

  const handleVideoProgressUpdate = useCallback(
    async (rawPos: number, rawDur: number) => {
      const pos = Math.floor(rawPos || 0);
      setCurrentSec(pos);
      if (!activity) return;
      const dur = Math.floor(rawDur || activity.durationSeconds || 0);
      if (dur > 0) {
        setVideoDurationSec(dur);
      }
      if (pos > maxWatchedRef.current) {
        maxWatchedRef.current = pos;
        setMaxWatchedSec(pos);
      }

      if (!isAuthenticated) return;
      if (Math.abs(pos - lastSavedSecRef.current) >= 8) {
        lastSavedSecRef.current = pos;
        try {
          await saveLessonActivityProgress(activity.id, {
            watchedSeconds: maxWatchedRef.current,
            lastPositionSeconds: pos,
            durationSeconds: dur,
          });
        } catch {
          // non-blocking
        }
      }
    },
    [activity, isAuthenticated]
  );

  const applyLocalActivityCompletion = useCallback(
    (prevList: ActivityCardDTO[], targetId: string) => {
      const marked = prevList.map((a) =>
        String(a.id || (a as any)._id || '') === targetId
          ? { ...a, completed: true, status: 'COMPLETED' as const }
          : a
      );
      const nonCompletion = marked.filter((a) => a.type !== 'COMPLETION');
      const required = nonCompletion.filter((a) =>
        a.type === 'CHECK'
          ? true
          : a.type === 'SURVEY'
          ? a.isRequired === true
          : a.isRequired !== false
      );
      const reqPool = required.length > 0 ? required : nonCompletion;
      const allReqDone = reqPool.length > 0 && reqPool.every((a) => a.completed);

      return marked.map((a) => {
        if (
          a.type === 'COMPLETION' &&
          allReqDone &&
          !String(a.lockReason || '').toLowerCase().includes('enroll')
        ) {
          return { ...a, isLocked: false, lockReason: '' };
        }
        return a;
      });
    },
    []
  );

  const handleMarkLessonComplete = async (autoFromEnd = false) => {
    if (!activity) return;
    if (activity.completed) {
      return;
    }
    if (!isAuthenticated) {
      if (onAuthRequired) onAuthRequired('login');
      else onNavigate('/login');
      return;
    }

    const isDocsLesson =
      activity.lessonFormat === 'pdf' ||
      activity.lessonFormat === 'notes' ||
      (Boolean(activity.documentUrl) && !activity.videoUrl) ||
      (!activity.videoUrl && activity.lessonFormat !== 'video');
    const isVideoLesson = activity.type === 'LESSON' && !isDocsLesson && Boolean(activity.videoUrl);

    try {
      setSavingProgress(true);
      setLessonNotice(null);
      const dur = Math.floor(videoRef.current?.duration || videoDurationSec || activity.durationSeconds || 0);
      const trackedWatched = Math.max(maxWatchedRef.current, maxWatchedSec, currentSec);
      const watchedToSave = isVideoLesson
        ? autoFromEnd
          ? Math.max(trackedWatched, dur)
          : trackedWatched
        : dur || 60;

      if (isVideoLesson && autoFromEnd && dur > 0) {
        maxWatchedRef.current = Math.max(maxWatchedRef.current, dur);
        setMaxWatchedSec((prev) => Math.max(prev, dur));
      }

      const res = await saveLessonActivityProgress(activity.id, {
        watchedSeconds: watchedToSave,
        lastPositionSeconds: Math.floor(videoRef.current?.currentTime || currentSec || dur),
        durationSeconds: dur,
        completed: true,
      });
      setActivity((prev) => (prev ? { ...prev, completed: true, status: 'COMPLETED' } : prev));
      setCourseActivities((prev) => applyLocalActivityCompletion(prev, activity.id));
      setDocProgressPct(100);
      notifyLearningUpdated();

      setLessonNotice('Marked as completed.');

      // Show Slim Floating Lesson Completion Toast for newly completed lessons (non-blocking)
      if (res?.isFirstCompletion) {
        emitLessonCompletionToast({
          activityId: activity.id,
          lessonTitle: activity.title,
          awardedXp: res?.awardedXp ?? 0,
          isFirstCompletion: true,
        });
      }

      // Only trigger module completion celebration popup when all required lessons in the module finish
      if (res?.celebration?.moduleJustCompleted) {
        const targetModId = String(res.celebration.moduleId || res.celebration.courseId || courseId);
        handleTriggerCompletionSequence(res.celebration, targetModId);
      }
    } catch (err: any) {
      setLessonNotice(err?.response?.data?.message || 'Could not complete lesson yet.');
    } finally {
      setSavingProgress(false);
    }
  };

  const handleGenerateAiSummary = async () => {
    if (!activity) return;
    const contentSource =
      activity.documentContent ||
      activity.description ||
      (activity.transcripts || []).map((t) => t.text).join(' ') ||
      activity.title;
    try {
      setLoadingSummary(true);
      const summary = await getAiSummary(contentSource, {
        courseTitle: activity.course?.title,
        moduleTitle: activity.title,
        contentType: activity.lessonFormat,
      });
      setAiSummary(summary);
    } catch {
      setAiSummary('Summary unavailable at this moment.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity) return;

    const quizQuestions =
      activity.quiz?.questions && activity.quiz.questions.length > 0
        ? activity.quiz.questions
        : DEFAULT_SAMPLE_QUIZ_QUESTIONS;

    const answeredCount = Object.keys(selectedAnswers).length;
    if (answeredCount < quizQuestions.length) {
      setQuizError('Please select an answer for all questions before submitting.');
      return;
    }

    if (!isAuthenticated) {
      if (onAuthRequired) onAuthRequired('login');
      else onNavigate('/login');
      return;
    }

    try {
      setSubmittingQuiz(true);
      setQuizError(null);
      const payloadAnswers = quizQuestions.map((q) => ({
        questionId: q.id,
        selectedOptionIndex: selectedAnswers[q.id] ?? -1,
      }));

      const res = await submitCheckQuiz(activity.id, payloadAnswers);
      setQuizResult(res);

      if (res.passed) {
        setActivity((prev) => (prev ? { ...prev, completed: true, status: 'COMPLETED' } : prev));
        setCourseActivities((prev) => applyLocalActivityCompletion(prev, activity.id));
        notifyLearningUpdated();

        if (res?.isFirstCompletion) {
          emitLessonCompletionToast({
            activityId: activity.id,
            lessonTitle: activity.title,
            awardedXp: res?.awardedXp ?? 0,
            isFirstCompletion: true,
          });
        }

        // Only trigger module completion popup if passing this quiz finished all required module lessons
        if (res?.celebration?.moduleJustCompleted) {
          const targetModId = String(res.celebration.moduleId || res.celebration.courseId || courseId);
          handleTriggerCompletionSequence(res.celebration, targetModId);
        }
      }
    } catch (err: any) {
      setQuizError(err?.response?.data?.message || 'Quiz submission failed.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleClaimBadge = async () => {
    if (!activity) return;
    if (!isAuthenticated) {
      if (onAuthRequired) onAuthRequired('login');
      else onNavigate('/login');
      return;
    }

    try {
      setClaimingBadge(true);
      setClaimError(null);
      const res = await claimCompletionBadge(activity.id);
      setActivity((prev) =>
        prev
          ? {
              ...prev,
              completed: true,
              status: 'COMPLETED',
              badgeClaimed: true,
              certificate: res.certificate as any,
            }
          : prev
      );
      setCourseActivities((prev) =>
        prev.map((a) => (a.id === activity.id ? { ...a, completed: true, status: 'COMPLETED' } : a))
      );
      notifyLearningUpdated();
      if (res?.celebration?.moduleJustCompleted) {
        const targetModId = String(res.celebration.moduleId || res.celebration.courseId || courseId);
        handleTriggerCompletionSequence(res.celebration, targetModId);
      }
      await loadAndOpenCertificateModal(res.certificate);
    } catch (err: any) {
      setClaimError(err?.response?.data?.message || 'Could not claim completion badge.');
    } finally {
      setClaimingBadge(false);
    }
  };

  const loadAndOpenCertificateModal = async (fallbackCert?: any) => {
    try {
      const full = await getCourseCertificate(courseId);
      setFullCertificate(full);
      setCertModalOpen(true);
    } catch {
      if (fallbackCert) {
        setFullCertificate({
          id: fallbackCert.id || 'cert-preview',
          userId: user?.id || 'usr-me',
          courseId,
          certificateNumber: fallbackCert.certificateNumber || 'ING-CERT',
          verificationCode: fallbackCert.verificationCode || 'ING-VERIFY',
          studentName: user?.name || 'Student',
          courseTitle: activity?.course?.title || 'Course Completion',
          formattedDate: new Date(fallbackCert.completionDate || Date.now()).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          }),
          issuedAt: fallbackCert.completionDate || new Date().toISOString(),
          status: 'ACTIVE',
          verificationUrl: `/verify-certificate/${fallbackCert.verificationCode}`,
          downloadUrl: `/api/certificates/${fallbackCert.id}/download`,
        });
        setCertModalOpen(true);
      }
    }
  };

  const handleDownloadPdf = async () => {
    if (!activity?.certificate && !fullCertificate) return;
    const certObj = fullCertificate || activity?.certificate;
    await downloadCertificatePdfFromData({
      studentName: user?.name || 'Student',
      courseTitle: activity?.course?.title || 'Course Completion',
      certificateNumber: certObj?.certificateNumber || 'ING-CERT',
      formattedDate: new Date(certObj?.completionDate || Date.now()).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      instructorName: 'INGAGE EDUTECH Faculty',
    });
  };

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity) return;
    if (!isAuthenticated) {
      if (onAuthRequired) onAuthRequired('login');
      else onNavigate('/login');
      return;
    }

    try {
      setSubmittingSurvey(true);
      const res = await submitSurveyResponse(activity.id, {
        rating: surveyRating,
        helpfulAspects: surveyChoice,
        comment: surveyComment,
        answers: {
          q_rating: surveyRating,
          q_clarity: surveyChoice,
          q_comment: surveyComment,
        },
      });
      setSurveySubmitted(true);
      setActivity((prev) => (prev ? { ...prev, completed: true, status: 'COMPLETED' } : prev));
      setCourseActivities((prev) => applyLocalActivityCompletion(prev, activity.id));
      notifyLearningUpdated();

      if (res?.isFirstCompletion) {
        emitLessonCompletionToast({
          activityId: activity.id,
          lessonTitle: activity.title,
          awardedXp: res?.awardedXp ?? 0,
          isFirstCompletion: true,
        });
      }

      if (res?.celebration?.moduleJustCompleted) {
        const targetModId = String(res.celebration.moduleId || res.celebration.courseId || courseId);
        handleTriggerCompletionSequence(res.celebration, targetModId);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit survey.');
    } finally {
      setSubmittingSurvey(false);
    }
  };

  const handleContentsChange = (val: string) => {
    if (val === 'overview') {
      onNavigate(courseOverviewUrl);
      return;
    }
    const target = courseActivities.find((a) => a.id === val);
    if (target && !target.isLocked) {
      onNavigate(buildActivityUrl(target.id));
    }
  };

  const handleFeedbackShortcut = () => {
    const surveyAct = courseActivities.find((a) => a.type === 'SURVEY' && !a.isLocked);
    if (surveyAct) {
      onNavigate(buildActivityUrl(surveyAct.id));
    } else {
      onNavigate(courseOverviewUrl);
    }
  };

  const activeActId = String(activity?.id || activityId || '');
  const currentIdx = courseActivities.findIndex(
    (a) => String(a.id || (a as any)._id || '') === activeActId
  );
  const prevActivity = currentIdx > 0 ? courseActivities[currentIdx - 1] : null;
  const nextActivity =
    currentIdx >= 0 && currentIdx < courseActivities.length - 1
      ? courseActivities[currentIdx + 1]
      : null;

  const canGoPrev = Boolean(prevActivity && !prevActivity.isLocked);
  const canGoNext = Boolean(nextActivity && !nextActivity.isLocked);

  const flushLessonProgressBeforeNavigate = useCallback(() => {
    if (!activity || activity.type !== 'LESSON' || !isAuthenticated) return;
    const isDocs =
      activity.lessonFormat === 'pdf' ||
      activity.lessonFormat === 'notes' ||
      (Boolean(activity.documentUrl) && !activity.videoUrl) ||
      (!activity.videoUrl && activity.lessonFormat !== 'video');
    if (isDocs) return;
    const dur = Math.floor(
      videoRef.current?.duration || videoDurationSec || activity.durationSeconds || 0
    );
    const pos = Math.floor(videoRef.current?.currentTime || currentSec || 0);
    const tracked = Math.max(maxWatchedRef.current, maxWatchedSec, pos);
    if (tracked > lastSavedSecRef.current) {
      lastSavedSecRef.current = tracked;
      void saveLessonActivityProgress(activity.id, {
        watchedSeconds: tracked,
        lastPositionSeconds: pos,
        durationSeconds: dur,
      }).catch(() => {});
    }
  }, [activity, currentSec, isAuthenticated, maxWatchedSec, videoDurationSec]);

  const handlePrevActivity = () => {
    if (!prevActivity || prevActivity.isLocked) return;
    flushLessonProgressBeforeNavigate();
    onNavigate(buildActivityUrl(prevActivity.id));
  };

  const handleNextActivity = () => {
    if (!activity) return;
    flushLessonProgressBeforeNavigate();

    if (nextActivity) {
      if (!nextActivity.isLocked) {
        onNavigate(buildActivityUrl(nextActivity.id));
        return;
      }

      const nonCompletion = courseActivities.filter((a) => a.type !== 'COMPLETION');
      const required = nonCompletion.filter((a) =>
        a.type === 'CHECK'
          ? true
          : a.type === 'SURVEY'
          ? a.isRequired === true
          : a.isRequired !== false
      );
      const reqPool = required.length > 0 ? required : nonCompletion;
      const allReqDone = reqPool.length > 0 && reqPool.every((a) => a.completed);

      if (
        nextActivity.type === 'COMPLETION' &&
        allReqDone &&
        !String(nextActivity.lockReason || '').toLowerCase().includes('enroll')
      ) {
        onNavigate(buildActivityUrl(nextActivity.id));
        return;
      }

      const nextUnlockedLater = courseActivities.slice(currentIdx + 1).find((a) => !a.isLocked);
      if (nextUnlockedLater) {
        onNavigate(buildActivityUrl(nextUnlockedLater.id));
        return;
      }

      if (String(nextActivity.lockReason || '').toLowerCase().includes('enroll')) {
        onNavigate(buildActivityUrl(nextActivity.id));
        return;
      }

      const msg =
        nextActivity.lockReason ||
        'Complete this lesson to unlock the next step.';
      setLessonNotice(msg);
      showToast(msg, { type: 'info' });
      return;
    }

    onNavigate(courseOverviewUrl);
  };

  const handleContinueAfterCelebration = () => {
    setIsCelebrationModalOpen(false);
    if (nextActivity && !nextActivity.isLocked) {
      onNavigate(buildActivityUrl(nextActivity.id));
    } else {
      onNavigate(courseOverviewUrl);
    }
  };

  const handleViewCertificateFromCelebration = () => {
    setIsCelebrationModalOpen(false);
    if (fullCertificate) {
      setCertModalOpen(true);
    } else {
      onNavigate('/my-learning');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-[#004A77]/20 border-t-[#004A77] rounded-full animate-spin mx-auto" />
          <p className="text-sm font-normal text-[#5F6368]">Loading activity workspace...</p>
        </div>
      </div>
    );
  }

  if (lockState) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-white rounded-[24px] border border-[#E0E2E5] p-8 shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#EEF2F7] text-[#1F1F1F] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-medium text-[#1F1F1F]">Activity Locked</h2>
            <p className="text-sm text-[#5F6368]">{lockState.message}</p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigate(courseOverviewUrl)}
              className="px-5 py-2.5 rounded-full bg-[#004A77] text-white text-sm font-medium hover:bg-[#003B60]"
            >
              Back to Course Overview
            </button>
            {lockState.requiresEnrollment && (
              <button
                onClick={() => onNavigate(`/courses/${courseId}`)}
                className="px-5 py-2.5 rounded-full border border-[#747775] bg-white text-[#1F1F1F] text-sm font-medium hover:bg-slate-50"
              >
                Enroll in Course
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (error || !activity) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E0E2E5] p-8 text-center shadow-xs">
          <h2 className="text-lg font-medium text-[#1F1F1F] mb-2">Activity Error</h2>
          <p className="text-sm text-[#5F6368] mb-6">{error || 'Activity could not be loaded.'}</p>
          <button
            onClick={() => onNavigate(courseOverviewUrl)}
            className="px-5 py-2.5 rounded-full bg-[#004A77] text-white text-sm font-medium"
          >
            Back to Course
          </button>
        </div>
      </div>
    );
  }

  const ytId = extractYouTubeId(activity.videoUrl);
  const isDocumentPdf =
    activity.lessonFormat === 'pdf' ||
    activity.lessonFormat === 'notes' ||
    (Boolean(activity.documentUrl) && !activity.videoUrl) ||
    (!activity.videoUrl && activity.lessonFormat !== 'video');
  const isVideoLesson = activity.type === 'LESSON' && !isDocumentPdf && Boolean(activity.videoUrl);
  const effectiveDurationSec =
    videoDurationSec > 0 ? videoDurationSec : Number(activity.durationSeconds || 0);
  const effectiveWatchedSec = Math.max(maxWatchedSec, currentSec);
  const watchPercentage =
    effectiveDurationSec > 0
      ? Math.min(100, Math.floor((effectiveWatchedSec / effectiveDurationSec) * 100))
      : 0;
  const canShowMarkComplete = !isVideoLesson || watchPercentage >= 80;
  const rawDoc = String(activity.documentUrl || '').trim();
  const proxyPdfUrl =
    rawDoc && rawDoc !== 'undefined' && rawDoc !== 'null' && rawDoc.length > 3
      ? `/api/upload/stream-pdf?url=${encodeURIComponent(rawDoc)}`
      : null;

  // Next button color progress percentage (0-49 Red, 50-79 Yellow, 80-100 Green)
  const quizQuestions =
    activity.quiz?.questions && activity.quiz.questions.length > 0
      ? activity.quiz.questions
      : DEFAULT_SAMPLE_QUIZ_QUESTIONS;

  const currentLessonProgressPct = activity.completed || activity.badgeClaimed
    ? 100
    : isVideoLesson
    ? watchPercentage
    : isDocumentPdf
    ? docProgressPct
    : activity.type === 'CHECK'
    ? quizResult?.passed
      ? 100
      : Math.round((Object.keys(selectedAnswers).length / Math.max(1, quizQuestions.length)) * 100)
    : 0;

  const nextButtonColorClass =
    currentLessonProgressPct >= 80
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
      : currentLessonProgressPct >= 50
      ? 'bg-yellow-400 hover:bg-yellow-500 text-slate-900 shadow-xs'
      : 'bg-red-600 hover:bg-red-700 text-white shadow-xs';

  return (
    <div className="min-h-screen bg-white text-[#1F1F1F] flex flex-col">
      {/* 1. Slim Top Google-Skills Breadcrumb Bar */}
      <header className="bg-white border-b border-[#E0E2E5]/70">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 min-h-12 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4">
          <nav className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#5F6368] min-w-0 flex-wrap sm:flex-nowrap">
            <button
              onClick={() => onNavigate('/')}
              className="p-1 rounded hover:bg-slate-100 text-[#1F1F1F] transition-colors shrink-0 cursor-pointer"
              aria-label="Home"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            {pathSlug && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
                <button
                  onClick={() => onNavigate(`/paths/${pathSlug}`)}
                  className="hover:text-[#1F1F1F] truncate max-w-[120px] sm:max-w-[220px] cursor-pointer"
                >
                  {pathSlug.replace(/-/g, ' ')}
                </button>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
            <button
              onClick={() => onNavigate(courseOverviewUrl)}
              className="hover:text-[#1F1F1F] truncate max-w-[140px] sm:max-w-[240px] cursor-pointer"
            >
              {activity.course?.title || 'Introduction to Image Generation'}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
            <span className="text-[#1F1F1F] font-normal truncate max-w-[160px] sm:max-w-none">{activity.title}</span>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isDocumentPdf && (
              <a
                href={activity.documentUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full border border-[#747775] hover:bg-slate-50 text-[#1F1F1F] text-xs font-medium transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#444746]" />
                <span>Download document</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleFeedbackShortcut}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full border border-[#747775] hover:bg-slate-50 text-[#1F1F1F] text-xs font-medium transition-colors cursor-pointer"
            >
              <PencilFeedbackIcon className="w-3.5 h-3.5 text-[#444746]" />
              <span className="hidden sm:inline">Send feedback</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Sub-Toolbar: Contents Outlined Select (Image 3, 4, 5) */}
      <div className="max-w-[1400px] w-full mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-2 sm:pb-3 flex items-center justify-between">
        <div className="relative inline-flex items-center w-full sm:w-auto">
          <span className="absolute -top-2.5 left-4 px-1.5 bg-white text-[11px] font-normal text-[#5F6368] leading-none pointer-events-none z-10">
            Contents
          </span>
          <select
            value={activity.id}
            onChange={(e) => handleContentsChange(e.target.value)}
            aria-label="Course activity contents"
            className="w-full sm:w-auto min-w-0 sm:min-w-[310px] max-w-full appearance-none bg-white border border-[#747775] rounded-full px-4 sm:px-5 py-2 sm:py-2.5 pr-10 text-xs sm:text-sm font-normal text-[#1F1F1F] focus:outline-none focus:border-[#004A77] cursor-pointer"
          >
            <option value="overview">Overview</option>
            {courseActivities.map((item, idx) => (
              <option key={item.id} value={item.id} disabled={item.isLocked}>
                {item.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#444746] absolute right-4 pointer-events-none" />
        </div>
      </div>

      {/* 3. Main Workspace Body */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pb-24">
        {/* ============================================================ */}
        {/* CASE 1: LESSON — PDF Document Viewer (matching Image 5)      */}
        {/* ============================================================ */}
        {activity.type === 'LESSON' && isDocumentPdf && (
          <div className="flex flex-col border border-[#E0E2E5] rounded-lg overflow-hidden bg-[#525659] text-white">
            {/* Dark Toolbar (matching Image 5) */}
            <div className="bg-[#202124] text-white flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3 py-2 select-none text-xs">
              {/* Left: hamburger + filename */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer shrink-0" title="Sidebar">
                  <AlignJustify className="w-4 h-4" />
                </button>
                <span className="text-xs sm:text-sm font-normal truncate text-white/90 max-w-[140px] min-[400px]:max-w-[200px] sm:max-w-md">
                  {activity.title || 'Course 2 - Intros/outros v1.3.4'}
                </span>
              </div>

              {/* Center: Page controls + zoom controls */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="bg-black/30 px-2 py-1 rounded text-white/90">1 / 1</span>
                <div className="flex items-center gap-1 border-l border-white/20 pl-1.5 sm:pl-2">
                  <button
                    onClick={() => {
                      setPdfZoom((z) => Math.max(25, z - 10));
                      if (!activity.completed) setDocProgressPct((p) => Math.max(p, 50));
                    }}
                    className="p-1 hover:bg-white/10 rounded cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="tabular-nums w-9 sm:w-10 text-center">{pdfZoom}%</span>
                  <button
                    onClick={() => {
                      setPdfZoom((z) => Math.min(150, z + 10));
                      if (!activity.completed) setDocProgressPct((p) => Math.max(p, 50));
                    }}
                    className="p-1 hover:bg-white/10 rounded cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="hidden sm:flex items-center gap-1 border-l border-white/20 pl-2">
                  <button className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Text selection">
                    <Type className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Hand tool">
                    <Hand className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1 hover:bg-white/10 rounded cursor-pointer" title="Rotate">
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
                {/* Summarize button */}
                <button
                  type="button"
                  onClick={handleGenerateAiSummary}
                  disabled={loadingSummary}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-xs font-normal text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{loadingSummary ? 'Summarizing...' : 'Summarize'}</span>
                </button>
              </div>

              {/* Right: Download & print */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <a
                  href={activity.documentUrl || '#'}
                  download
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => window.print()}
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                  title="Print"
                >
                  <Printer className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document Canvas with Left Thumbnail Sidebar (matching Image 5) */}
            <div className="flex flex-1 min-h-[380px] sm:min-h-[560px] bg-[#525659] p-2 sm:p-4 gap-2 sm:gap-4">
              {/* Left thumbnail bar */}
              <div className="hidden sm:block w-36 shrink-0 bg-[#323639] rounded p-2 text-center text-xs space-y-2">
                <div className="border-2 border-[#8AB4F8] rounded p-1.5 bg-white text-[#1F1F1F] shadow-sm cursor-pointer">
                  <div className="h-20 bg-slate-100 flex flex-col justify-center items-center p-2 text-[8px] text-slate-500 overflow-hidden leading-tight text-center">
                    <div className="font-semibold text-slate-800 line-clamp-2">{activity.title}</div>
                    <div className="mt-1 line-clamp-3">{activity.description || 'Slide 1'}</div>
                  </div>
                </div>
                <span className="text-white/70">1</span>
              </div>

              {/* Main Document Viewer Canvas */}
              <div
                ref={docViewerRef}
                onScroll={(e) => {
                  if (activity.completed) return;
                  const el = e.currentTarget;
                  const maxScroll = el.scrollHeight - el.clientHeight;
                  if (maxScroll > 0 && el.scrollTop / maxScroll >= 0.5) {
                    setDocProgressPct((p) => Math.max(p, 50));
                  }
                }}
                className="flex-1 flex justify-center items-start overflow-auto"
              >
                {proxyPdfUrl ? (
                  <iframe
                    key={proxyPdfUrl}
                    ref={pdfIframeRef}
                    src={proxyPdfUrl}
                    title={activity.title}
                    className="w-full h-[620px] bg-white rounded shadow-md border-0"
                  />
                ) : (
                  <div className="w-full max-w-4xl bg-white text-[#1F1F1F] p-8 sm:p-12 rounded shadow-lg min-h-[520px] flex flex-col justify-between">
                    <div className="space-y-6">
                      <div className="flex items-start justify-between gap-6">
                        <div className="space-y-4 max-w-xl">
                          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#1F1F1F]">
                            {activity.title}
                          </h1>
                          <p className="text-sm text-[#3C4043] leading-relaxed">
                            {activity.documentContent ||
                              'Congratulations on completing this section! Continue your learning journey and explore subsequent modules to earn your verified credential and skill badge.'}
                          </p>
                          <div className="text-xs text-[#5F6368] space-y-1 pt-2">
                            <div>1. Complete any unfinished activities.</div>
                            <div>2. Check your knowledge in the required quiz.</div>
                            <div>3. Earn and claim your digital skill badge upon completion.</div>
                          </div>
                        </div>

                        {/* Skill Badge Card Preview (Image 5) */}
                        <div className="w-56 p-4 rounded-xl border border-slate-200 bg-white shadow-2xs text-center space-y-2 shrink-0">
                          <div className="text-xs font-medium text-[#1A73E8]">Google Cloud</div>
                          <div className="font-semibold text-xs text-[#1F1F1F] leading-snug">
                            Set Up an App Dev Environment on Google Cloud
                          </div>
                          <div className="pt-2 text-[10px] text-slate-500 uppercase tracking-wider">
                            SKILL BADGE • INTRODUCTORY
                          </div>
                          <div className="w-full h-1 bg-gradient-to-r from-blue-500 via-amber-400 to-emerald-500 rounded-full mt-2" />
                        </div>
                      </div>
                    </div>

                    <div className="pt-8 text-right text-xs text-slate-400">
                      Google Cloud
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 2: LESSON — Video + Synced Transcript Split View       */}
        {/* ============================================================ */}
        {activity.type === 'LESSON' && !isDocumentPdf && (
          <VideoWithTranscript
            key={activity.id}
            videoId={activity.id}
            videoUrl={
              activity.videoUrl
                ? getAccessibleImageUrl(activity.videoUrl) || activity.videoUrl
                : undefined
            }
            title={activity.title}
            youtubeId={ytId}
            initialPositionSeconds={activity.lastPositionSeconds || 0}
            externalVideoRef={videoRef}
            onTimeUpdate={handleVideoProgressUpdate}
            onVideoEnded={() => {
              if (!activity.completed) {
                handleMarkLessonComplete(true);
              }
            }}
            onPreventContextMenu={(e) => e.preventDefault()}
            videoOverlay={
              <>
                {/* Dynamic Floating Forensic Watermark (Deters phone filming & external screen recording) */}
                <div
                  className="absolute pointer-events-none select-none transition-all duration-1000 ease-in-out z-20"
                  style={{
                    top: watermarkPos.top,
                    left: watermarkPos.left,
                    opacity: 0.38,
                  }}
                >
                  <div className="px-2.5 py-1 rounded-md bg-black/55 backdrop-blur-xs text-white text-[10px] sm:text-xs font-mono font-medium tracking-wide shadow-md flex items-center gap-1.5 border border-white/10">
                    <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate max-w-[120px] sm:max-w-none">{user?.name || user?.email || 'Verified Learner'}</span>
                    <span>•</span>
                    <span>ID: {user?.id || (user as any)?._id || 'ING-STU'}</span>
                    <span>•</span>
                    <span>{watermarkTime}</span>
                  </div>
                </div>

                {/* Privacy Shield on Window Blur / Screen Capture Attempt */}
                {isScreenShieldActive && (
                  <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white z-30 select-none">
                    <div className="w-14 h-14 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mb-3">
                      <ShieldAlert className="w-7 h-7" />
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-white mb-1">
                      Protected Course Material
                    </h3>
                    <p className="text-xs text-slate-300 max-w-sm mb-4">
                      {screenShieldReason ||
                        'Recording or screenshot utility detected. Video playback is paused for copyrighted content protection.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsScreenShieldActive(false);
                        if (videoRef.current) videoRef.current.play().catch(() => {});
                      }}
                      className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md transition-colors cursor-pointer"
                    >
                      Resume Playback
                    </button>
                  </div>
                )}
              </>
            }
            fallbackVisual={
              /* Presentation Slide Canvas fallback when lesson has no videoUrl */
              <div className="aspect-video relative bg-white p-4 sm:p-8 md:p-12 flex flex-col justify-between select-none">
                <div className="flex items-center gap-2">
                  <span className="text-sm sm:text-lg font-medium text-[#1F1F1F] tracking-tight">
                    <span className="text-[#4285F4]">G</span>
                    <span className="text-[#EA4335]">o</span>
                    <span className="text-[#FBBC04]">o</span>
                    <span className="text-[#4285F4]">g</span>
                    <span className="text-[#34A853]">l</span>
                    <span className="text-[#EA4335]">e</span>{' '}
                    <span className="text-[#5F6368] font-normal">Cloud</span>
                  </span>
                </div>

                <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center">
                  <div className="col-span-8 sm:col-span-7 space-y-1 sm:space-y-2">
                    <h1 className="text-base sm:text-2xl md:text-4xl font-normal text-[#1F1F1F] leading-tight tracking-tight line-clamp-3 sm:line-clamp-none">
                      {activity.title || 'Introduction to Image Generation'}
                    </h1>
                  </div>

                  <div className="col-span-4 sm:col-span-5 flex items-center justify-center relative h-24 sm:h-36 origin-right scale-65 sm:scale-100">
                    <div className="absolute top-2 left-6 sm:left-12 w-5 sm:w-6 h-5 sm:h-6 bg-[#34A853] rotate-45 rounded-xs" />
                    <div className="absolute top-6 sm:top-8 left-2 sm:left-6 w-12 sm:w-16 h-12 sm:h-16 rounded-full bg-white border border-slate-200 shadow-sm" />
                    <div className="absolute top-12 sm:top-16 left-12 sm:left-20 w-12 sm:w-16 h-12 sm:h-16 bg-[#4285F4] rounded-sm" />
                    <div className="absolute bottom-2 right-2 sm:right-4 w-0 h-0 border-l-[14px] sm:border-l-[18px] border-l-transparent border-r-[14px] sm:border-r-[18px] border-r-transparent border-b-[24px] sm:border-b-[32px] border-b-[#FBBC04]" />
                    <div className="absolute bottom-0 right-6 sm:right-10 w-12 sm:w-16 h-6 sm:h-8 bg-[#EA4335] rounded-b-full" />
                  </div>
                </div>

                <div className="text-[11px] sm:text-sm text-[#1F1F1F] space-y-0.5">
                  <div className="font-normal text-[#1F1F1F]">Kyle Steckler</div>
                  <div className="text-[10px] sm:text-xs text-[#5F6368]">Machine Learning Engineer</div>
                  <div className="text-[10px] sm:text-xs text-[#5F6368]">Advanced Solutions Lab Google Cloud</div>
                </div>
              </div>
            }
            belowVideo={
              lessonNotice ? (
                <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#1F1F1F]">
                  {lessonNotice}
                </div>
              ) : undefined
            }
          />
        )}

        {/* ============================================================ */}
        {/* CASE 3: CHECK — Centered Quiz (matching Image 4)             */}
        {/* ============================================================ */}
        {activity.type === 'CHECK' && (
          <div className="max-w-2xl mx-auto pt-6 sm:pt-8 space-y-8">
            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-normal text-[#1F1F1F] tracking-tight">
                {activity.title || 'Introduction to Image Generation: Quiz'}
              </h1>
              <p className="text-sm text-[#5F6368]">
                Passing score: {activity.quiz?.passPercentage || 80}%
              </p>
            </div>

            {quizError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
                {quizError}
              </div>
            )}

            {quizResult && (
              <div
                className={`p-5 rounded-2xl border space-y-1.5 ${
                  quizResult.passed
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center justify-between font-medium text-base">
                  <span>{quizResult.passed ? 'Quiz Passed!' : 'Score Below Passing Threshold'}</span>
                  <span>{quizResult.percentage}%</span>
                </div>
                <p className="text-sm">{quizResult.message}</p>
              </div>
            )}

            <form onSubmit={handleSubmitQuiz} className="space-y-8 pt-2">
              {quizQuestions.map((q, qIdx) => {
                const evalItem = quizResult?.evaluatedAnswers?.find((e) => e.questionId === q.id);
                return (
                  <div key={q.id} className="space-y-3">
                    <div className="flex items-start gap-3 text-base text-[#1F1F1F] font-normal leading-relaxed">
                      <span className="shrink-0 text-[#1F1F1F]">{qIdx + 1}.</span>
                      <span>{q.questionText}</span>
                    </div>

                    <div className="pl-6 space-y-3">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = selectedAnswers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className="flex items-center gap-3 cursor-pointer text-sm text-[#3C4043] hover:text-[#1F1F1F]"
                          >
                            <input
                              type="radio"
                              name={`quiz_q_${q.id}`}
                              checked={isSelected}
                              disabled={Boolean(quizResult)}
                              onChange={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="w-4 h-4 accent-[#004A77] cursor-pointer"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="pl-6 pt-2">
                {quizResult ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuizResult(null);
                      setSelectedAnswers({});
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2 rounded-full border border-[#747775] bg-white hover:bg-slate-50 text-sm font-medium text-[#1F1F1F] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retake Quiz
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submittingQuiz}
                    className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submittingQuiz ? 'Checking...' : 'Submit Quiz'}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 4: COMPLETION — Badge Claim Modal / Card                 */}
        {/* ============================================================ */}
        {activity.type === 'COMPLETION' && (
          <div className="max-w-xl mx-auto pt-8 text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center mx-auto">
              <Check className="w-10 h-10 stroke-[2.5]" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-normal text-[#1F1F1F]">
                {activity.badgeTitle || 'Completion'}
              </h1>
              <p className="text-sm text-[#5F6368] leading-relaxed">
                {activity.badgeDescription || 'Confirms all required activities are complete.'}
              </p>
            </div>

            {claimError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
                {claimError}
              </div>
            )}

            {activity.badgeClaimed || activity.completed ? (
              <div className="bg-[#F8FAFD] rounded-[24px] border border-[#E0E2E5] p-6 space-y-4">
                <div className="inline-flex items-center gap-2 text-emerald-700 font-medium text-sm">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                  Badge & Certificate Claimed!
                </div>
                {activity.certificate && (
                  <div className="text-xs text-[#5F6368] space-y-1">
                    <div>Certificate ID: <strong>{activity.certificate.certificateNumber}</strong></div>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    onClick={() => loadAndOpenCertificateModal(activity.certificate)}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#004A77] text-white text-xs sm:text-sm font-medium hover:bg-[#003B60] cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    View Certificate
                  </button>
                  <button
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[#747775] bg-white text-[#1F1F1F] text-xs sm:text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-2">
                <button
                  onClick={handleClaimBadge}
                  disabled={claimingBadge}
                  className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  {claimingBadge ? 'Minting Badge...' : 'Claim Badge & Certificate'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 5: SURVEY — Feedback Form                               */}
        {/* ============================================================ */}
        {activity.type === 'SURVEY' && (
          <div className="max-w-xl mx-auto pt-6 space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-normal text-[#1F1F1F]">{activity.title}</h1>
              <p className="text-sm text-[#5F6368]">
                {activity.description || 'Help INGAGE EDUTECH improve this course with your feedback.'}
              </p>
            </div>

            {surveySubmitted && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2.5">
                <Check className="w-5 h-5 stroke-[2.5]" />
                Thank you! Your feedback has been saved.
              </div>
            )}

            <form onSubmit={handleSubmitSurvey} className="space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-normal text-[#1F1F1F]">
                  1. How would you rate this course overall?
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSurveyRating(star)}
                      className={`p-2 rounded-full border transition-all cursor-pointer ${
                        surveyRating >= star
                          ? 'bg-amber-50 border-amber-300 text-amber-500'
                          : 'bg-[#F8FAFD] border-slate-200 text-slate-400'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${surveyRating >= star ? 'fill-amber-400' : ''}`} />
                    </button>
                  ))}
                  <span className="text-xs font-normal text-[#5F6368] ml-2">{surveyRating} / 5</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-normal text-[#1F1F1F]">
                  2. Share any additional suggestions:
                </label>
                <textarea
                  rows={4}
                  value={surveyComment}
                  onChange={(e) => setSurveyComment(e.target.value)}
                  placeholder="What worked well? What topics should we expand?"
                  className="w-full rounded-xl border border-[#747775] bg-white px-4 py-3 text-sm text-[#1F1F1F] focus:border-[#004A77] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingSurvey}
                className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submittingSurvey ? 'Submitting...' : surveySubmitted ? 'Update Feedback' : 'Submit Survey'}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* 4. Bottom Navigation Bar matching Image 3, 4, 5 (< Previous | Mark as completed -> | Next >) */}
      <footer className="sticky bottom-0 z-20 bg-white border-t border-[#E0E2E5]">
        <div className="max-w-[1400px] mx-auto px-2.5 sm:px-6 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-1.5 sm:gap-4">
          {/* Previous Button (Always Purple) */}
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={handlePrevActivity}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] min-[375px]:text-xs sm:text-sm font-medium transition-colors shrink-0 ${
              canGoPrev
                ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-xs cursor-pointer'
                : 'bg-purple-600/60 text-white/90 cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
            <span className="hidden min-[360px]:inline">Previous</span>
            <span className="min-[360px]:hidden">Prev</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {activity.type === 'LESSON' && (
              activity.completed ? (
                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700 text-[11px] min-[375px]:text-xs sm:text-sm font-medium">
                  <Check className="w-3.5 sm:w-4 h-3.5 sm:h-4 stroke-[2.5]" />
                  <span>Completed</span>
                </span>
              ) : canShowMarkComplete ? (
                <button
                  type="button"
                  onClick={() => handleMarkLessonComplete(false)}
                  disabled={savingProgress}
                  className="inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-1.5 sm:py-2 rounded-full border border-[#747775] bg-white hover:bg-slate-50 text-[11px] min-[375px]:text-xs sm:text-sm font-medium text-[#1F1F1F] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span>{savingProgress ? 'Saving...' : 'Mark completed'}</span>
                  <ArrowRight className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
                </button>
              ) : (
                <span
                  title="Watch at least 80% of this video lesson to unlock Mark completed"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-200 bg-slate-50 text-slate-500 text-[11px] min-[375px]:text-xs sm:text-sm font-medium"
                >
                  <span>{watchPercentage}% watched • Watch 80% to complete</span>
                </span>
              )
            )}

            {/* Next Button (Red <50%, Yellow 50-79%, Green >=80%/Completed) */}
            <button
              type="button"
              onClick={handleNextActivity}
              title={
                nextActivity
                  ? `Next: ${nextActivity.title} (${currentLessonProgressPct}% lesson progress)`
                  : `Finish & return to course overview (${currentLessonProgressPct}% lesson progress)`
              }
              className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] min-[375px]:text-xs sm:text-sm font-medium transition-colors shrink-0 cursor-pointer ${nextButtonColorClass}`}
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
            </button>
          </div>
        </div>
      </footer>

      <CertificateViewModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        certificate={fullCertificate}
        onNavigate={onNavigate}
      />

      {/* 1.5–2s Small GIF Animation Overlay Before Module Completion Popup */}
      <LessonCompletionAnimationOverlay
        isVisible={isCompletionAnimationPlaying}
        mode={completionAnimationMode}
        lessonTitle={
          celebrationModalData?.moduleTitle ||
          celebrationModalData?.courseTitle ||
          activity?.course?.title
        }
        durationMs={1800}
        onAnimationComplete={handleFinishCompletionAnimation}
      />

      {/* Module Completion & Career Eligibility Celebration Modal */}
      <LessonCompletionJobModal
        isOpen={isCelebrationModalOpen}
        celebrationData={celebrationModalData}
        onClose={() => setIsCelebrationModalOpen(false)}
        onContinueLearning={handleContinueAfterCelebration}
        onViewCertificate={handleViewCertificateFromCelebration}
        onNavigate={onNavigate}
      />
    </div>
  );
};

export default ActivityPlayerPage;
