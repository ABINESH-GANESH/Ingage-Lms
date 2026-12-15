import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Edit2,
  Eye,
  EyeOff,
  FileText,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  PlayCircle,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Upload,
  Video,
  Loader2,
  FileUp,
  X,
} from 'lucide-react';
import {
  getCourseOverview,
  LEARNING_UPDATED_EVENT,
  CourseOverviewDTO,
  ActivityCardDTO,
  ActivityType,
  LessonFormat,
  StudioActivityDTO,
  StudioQuizQuestionPayload,
  TranscriptSegmentDTO,
  updateStudioCourse,
  deleteStudioCourse,
  toggleCoursePublish,
  createStudioActivity,
  updateStudioActivity,
  deleteStudioActivity,
  reorderStudioActivities,
  toggleActivityPublish,
  notifyLearningUpdated,
} from '../api/learningWorkflowApi';
import { createPaymentOrder } from '../api/paymentApi';
import { uploadMediaFile } from '../api/adminApi';
import { uploadCourseVideo, uploadCourseDocument, deleteCloudinaryAssetByUrl } from '../services/cloudinaryService';
import { generateQuizFromContent } from '../api/aiApi';
import { AdminTranscriptEditor } from '../components/learning/AdminTranscriptEditor';
import {
  TranscriptCue,
  TranscriptStatus,
  formatCueTime,
  generateVideoTranscript,
  normalizeCuesClient,
  parseSubtitleTextClient,
} from '../api/videoTranscriptApi';
import { useAppSelector } from '../store/hooks';
import { CHAMFER_OCTAGON_CLIP, ChamferCornerBrackets } from '../components/scifi-grid/OctagonCard';
import { useToast } from '../components/toast/useToast.js';
import {
  IngageHeroBanner,
  IngageFolderCard,
  IngageAddFolderCard,
} from '../components/learning/IngageLearningDesign';
import {
  FourPetalGlyph,
  GoogleSkillsFloralBadge,
  PencilFeedbackIcon,
} from './LearningPathPage';

const unwrapCleanMediaUrl = (raw?: string): string => {
  const val = String(raw || '').trim();
  if (!val) return '';
  const match = val.match(/(?:\/api\/upload\/(?:proxy-image|stream-pdf)\?url=)(.+)$/i);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return val;
};

interface CourseOverviewPageProps {
  courseId: string;
  onNavigate: (path: string) => void;
  onAuthRequired?: (mode?: 'login' | 'signup') => void;
}

const formatRelativeDate = (dateStr?: string) => {
  if (!dateStr) return 'Updated 3 months ago';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Updated 3 months ago';
  const diffDays = Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
  if (diffDays < 1) return 'Updated today';
  if (diffDays < 30) return `Updated ${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `Updated ${months} month${months === 1 ? '' : 's'} ago`;
  const years = Math.floor(months / 12);
  return `Updated ${years} year${years === 1 ? '' : 's'} ago`;
};

const DEFAULT_QUIZ_QUESTION = (): StudioQuizQuestionPayload => ({
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  explanation: '',
});

export const parseTranscriptText = (text: string): TranscriptSegmentDTO[] => {
  if (!text || !text.trim()) return [];
  // Support WebVTT / SRT syntax cleanly when pasted or uploaded
  if (text.includes('-->') || text.trimStart().startsWith('WEBVTT')) {
    return parseSubtitleTextClient(text).map((cue) => ({
      time: formatCueTime(cue.start),
      seconds: cue.start,
      text: cue.text,
    }));
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const segments: TranscriptSegmentDTO[] = [];

  for (const line of lines) {
    // Match timestamps like 00:00, 01:23, 1:23, [01:23], 00:01:23, 00:01:23.456
    const match = line.match(/^\[?(\d{1,2}:)?(\d{1,2}):(\d{2})(\.\d+)?\]?\s*[:-]?\s*(.*)$/);
    if (match) {
      const hours = match[1] ? parseInt(match[1].replace(':', ''), 10) : 0;
      const minutes = parseInt(match[2], 10);
      const seconds = parseInt(match[3], 10);
      const totalSec = hours * 3600 + minutes * 60 + seconds;
      const formattedTime = `${String(hours > 0 ? hours * 60 + minutes : minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      const cueText = match[5]?.trim() || '';
      if (cueText) {
        segments.push({
          time: formattedTime,
          seconds: totalSec,
          text: cueText,
        });
      }
    } else {
      const prevSec = segments.length > 0 ? segments[segments.length - 1].seconds + 20 : 0;
      const mins = Math.floor(prevSec / 60);
      const secs = prevSec % 60;
      segments.push({
        time: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
        seconds: prevSec,
        text: line,
      });
    }
  }

  return segments.sort((a, b) => a.seconds - b.seconds);
};

export const CourseOverviewPage: React.FC<CourseOverviewPageProps> = ({
  courseId,
  onNavigate,
  onAuthRequired,
}) => {
  const { user, isAuthenticated } = useAppSelector((s) => s.auth);
  const isAdmin = Boolean(
    user &&
    ['admin', 'super_admin', 'role_admin', 'instructor'].includes(String(user.role).toLowerCase()) &&
    !['student', 'learner'].includes(String(user.role).toLowerCase())
  );

  const [course, setCourse] = useState<CourseOverviewDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedContentsActId, setSelectedContentsActId] = useState<string>('overview');
  const { showToast: globalShowToast } = useToast();

  // Admin Studio States
  const [isPreviewingAsStudent, setIsPreviewingAsStudent] = useState(false);
  const [editCourseModalOpen, setEditCourseModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [savingActivity, setSavingActivity] = useState(false);
  const [generatingAiQuiz, setGeneratingAiQuiz] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Edit Course Form State
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    duration: '30 minutes',
    level: 'Introductory',
    points: 10,
    instructorName: '',
    thumbnail: '',
    objectivesText: '',
    published: true,
  });

  // Activity Builder State (Lesson, Check, Completion, Survey)
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [activityForm, setActivityForm] = useState<{
    type: ActivityType;
    title: string;
    description: string;
    duration: string;
    isRequired: boolean;
    lessonFormat: LessonFormat;
    videoUrl: string;
    documentUrl: string;
    documentContent: string;
    quizPassPercentage: number;
    quizQuestions: StudioQuizQuestionPayload[];
    badgeTitle: string;
    badgeDescription: string;
    badgeImageUrl: string;
    published: boolean;
    transcripts: TranscriptSegmentDTO[];
    transcriptsRawText: string;
    transcriptCues?: TranscriptCue[];
    transcriptStatus?: TranscriptStatus;
    transcriptError?: string;
  }>({
    type: 'LESSON',
    title: '',
    description: '',
    duration: '15 minutes',
    isRequired: false,
    lessonFormat: 'video',
    videoUrl: '',
    documentUrl: '',
    documentContent: '',
    quizPassPercentage: 80,
    quizQuestions: [DEFAULT_QUIZ_QUESTION()],
    badgeTitle: '',
    badgeDescription: '',
    badgeImageUrl: '',
    published: true,
    transcripts: [],
    transcriptsRawText: '',
    transcriptCues: [],
    transcriptStatus: 'pending',
    transcriptError: '',
  });

  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);
  const badgeImageInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const srtFileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [uploadSlowNotice, setUploadSlowNotice] = useState(false);
  const videoUploadAbortRef = useRef<AbortController | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  useEffect(() => {
    if (!uploadingVideo) {
      setUploadSlowNotice(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setUploadSlowNotice(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [uploadingVideo]);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    globalShowToast(text, { type });
  };

  const handleCancelVideoUpload = () => {
    if (videoUploadAbortRef.current) {
      videoUploadAbortRef.current.abort();
      videoUploadAbortRef.current = null;
    }
    setUploadingVideo(false);
    setVideoUploadProgress(0);
    if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    showToast('Video upload cancelled.', 'info');
  };

  const queryPathSlug =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('path') || undefined
      : undefined;

  const fetchOverview = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      const data = await getCourseOverview(courseId, queryPathSlug);
      setCourse(data);
      if (data) {
        setCourseForm({
          title: data.title || '',
          description: data.description || '',
          duration: data.duration || '30 minutes',
          level: data.level || 'Introductory',
          points: data.points || 10,
          instructorName: (data as any).instructorName || (data as any).instructor?.name || '',
          thumbnail: (data as any).thumbnail || '',
          objectivesText: Array.isArray((data as any).learningObjectives)
            ? (data as any).learningObjectives.join('\n')
            : '',
          published: Boolean(data.published),
        });
      }
    } catch (err: any) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Unable to load course overview.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [courseId, queryPathSlug]);

  useEffect(() => {
    fetchOverview(false);
    const handler = () => fetchOverview(true);
    window.addEventListener(LEARNING_UPDATED_EVENT, handler);
    return () => window.removeEventListener(LEARNING_UPDATED_EVENT, handler);
  }, [fetchOverview]);

  const activePathSlug = queryPathSlug || course?.learningPath?.slug;

  const buildActivityPath = (activityId: string) => {
    const base = `/courses/${course?.slug || courseId}/activities/${activityId}`;
    return activePathSlug ? `${base}?path=${encodeURIComponent(activePathSlug)}` : base;
  };

  const handleOpenActivity = (act: ActivityCardDTO) => {
    if (act.isLocked) {
      setBannerMessage(act.lockReason || 'Complete required activities to unlock.');
      return;
    }
    onNavigate(buildActivityPath(act.id));
  };

  const handleEnrollOrStart = async () => {
    if (!course) return;

    if (course.isEnrolled) {
      const nextAct =
        course.activities.find((a) => !a.completed && !a.isLocked) ||
        course.activities.find((a) => !a.isLocked) ||
        course.activities[0];
      if (nextAct) {
        onNavigate(buildActivityPath(nextAct.id));
      }
      return;
    }

    if (!isAuthenticated) {
      if (onAuthRequired) onAuthRequired('login');
      else onNavigate('/login');
      return;
    }

    if (course.isFree || course.price === 0) {
      try {
        setEnrolling(true);
        await createPaymentOrder(course.id as any);
        notifyLearningUpdated();
        await fetchOverview();
        setBannerMessage('Enrolled successfully! All course activities are now unlocked.');
      } catch (err: any) {
        setBannerMessage(err?.response?.data?.message || 'Enrollment failed.');
      } finally {
        setEnrolling(false);
      }
    } else {
      onNavigate(`/courses/${course.slug || course.id}`);
    }
  };

  const handleContentsChange = (val: string) => {
    setSelectedContentsActId(val);
    if (val !== 'overview' && course) {
      const act = course.activities.find((a) => a.id === val);
      if (act) handleOpenActivity(act);
    }
  };

  const handleFeedbackClick = () => {
    if (!course) return;
    const surveyAct = course.activities.find((a) => a.type === 'SURVEY');
    if (surveyAct) {
      handleOpenActivity(surveyAct);
    }
  };

  // ---------------- ADMIN ACTIONS ----------------
  const handleToggleCoursePublish = async () => {
    if (!course) return;
    try {
      const nextStatus = !course.published;
      await toggleCoursePublish(course.id, nextStatus);
      showToast(nextStatus ? 'Course published!' : 'Course saved as Draft.');
      await fetchOverview();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update publish state.', 'error');
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    try {
      setSavingCourse(true);
      const objectives = courseForm.objectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await updateStudioCourse(course.id, {
        title: courseForm.title,
        description: courseForm.description,
        duration: courseForm.duration,
        level: courseForm.level,
        points: Number(courseForm.points) || 10,
        instructorName: courseForm.instructorName,
        thumbnail: courseForm.thumbnail,
        objectives: objectives,
        published: courseForm.published,
      });

      showToast('Course details saved!');
      setEditCourseModalOpen(false);
      await fetchOverview();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update course.', 'error');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleCourseThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingMedia(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setCourseForm((c) => ({ ...c, thumbnail: res.fileUrl }));
      showToast('Course thumbnail uploaded to Cloudinary!');
    } catch {
      showToast('Thumbnail upload failed.', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  // Video & Media Upload Handlers for Device Files
  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Probe duration using video element
    try {
      const probeVideo = document.createElement('video');
      probeVideo.preload = 'metadata';
      probeVideo.src = URL.createObjectURL(file);
      probeVideo.onloadedmetadata = () => {
        window.URL.revokeObjectURL(probeVideo.src);
        const totalSecs = Math.round(probeVideo.duration);
        if (totalSecs > 0) {
          const mins = Math.floor(totalSecs / 60);
          const secs = totalSecs % 60;
          const durStr = mins > 0 ? `${mins} min${secs > 0 ? ` ${secs}s` : ''}` : `${secs}s`;
          setActivityForm((prev) => ({
            ...prev,
            duration: prev.duration === '15 minutes' || !prev.duration ? durStr : prev.duration,
          }));
        }
      };
    } catch {
      // ignore probe error
    }

    const controller = new AbortController();
    videoUploadAbortRef.current = controller;

    try {
      setUploadingVideo(true);
      setVideoUploadProgress(1);
      const res = await uploadCourseVideo(
        file,
        (p) => setVideoUploadProgress(p),
        controller.signal
      );
      const finalUrl = res.secure_url || res.url;
      if (!finalUrl) {
        throw new Error('Upload did not return a valid video URL.');
      }
      setActivityForm((prev) => ({
        ...prev,
        videoUrl: finalUrl,
      }));
      showToast('Video uploaded successfully! Generating transcript automatically...');
      if ((activityForm.transcripts || []).length === 0) {
        setActivityForm((prev) => ({ ...prev, transcriptStatus: 'processing', transcriptError: '' }));
        void generateVideoTranscript(editingActivityId, { videoUrl: finalUrl, videoType: 'upload' })
          .then((gen) => {
            const legacy = gen.transcript.map((c) => ({
              time: formatCueTime(c.start),
              seconds: c.start,
              text: c.text,
            }));
            setActivityForm((prev) => ({
              ...prev,
              transcriptCues: gen.transcript,
              transcripts: legacy,
              transcriptsRawText: legacy.map((l) => `${l.time} ${l.text}`).join('\n'),
              transcriptStatus: 'completed',
              transcriptError: '',
            }));
            showToast(`Auto-generated ${gen.transcript.length} transcript segments!`);
          })
          .catch((genErr: any) => {
            const msg = genErr?.response?.data?.message || genErr?.message || 'Auto-transcription skipped.';
            setActivityForm((prev) => ({ ...prev, transcriptStatus: 'failed', transcriptError: msg }));
          });
      }
    } catch (err: any) {
      if (
        controller.signal.aborted ||
        err?.name === 'AbortError' ||
        err?.name === 'CanceledError' ||
        err?.code === 'ERR_CANCELED'
      ) {
        return;
      }
      // Fallback to uploadMediaFile only for small files (<= 4 MB)
      if (file.size <= 4 * 1024 * 1024) {
        try {
          const fallbackRes = await uploadMediaFile(file, 'video');
          const fallbackUrl = fallbackRes.secure_url || fallbackRes.url || fallbackRes.fileUrl;
          if (fallbackUrl) {
            setActivityForm((prev) => ({
              ...prev,
              videoUrl: fallbackUrl,
            }));
            showToast('Video uploaded successfully!');
            return;
          }
        } catch {
          // failed fallback
        }
      }
      showToast(err?.response?.data?.message || err?.message || 'Video upload failed. Check your file format.', 'error');
    } finally {
      videoUploadAbortRef.current = null;
      setUploadingVideo(false);
      setVideoUploadProgress(0);
      if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    }
  };

  const handlePdfFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPdf(true);
      const res = await uploadCourseDocument(file);
      const finalUrl = unwrapCleanMediaUrl(res.secure_url || res.url);
      setActivityForm((prev) => ({
        ...prev,
        documentUrl: finalUrl,
      }));
      showToast('PDF / PPT document uploaded successfully!');
    } catch (err: any) {
      try {
        const fb = await uploadMediaFile(file, 'document');
        const fbUrl = unwrapCleanMediaUrl(fb.secure_url || fb.url || fb.fileUrl);
        if (fbUrl) {
          setActivityForm((prev) => ({ ...prev, documentUrl: fbUrl }));
          showToast('Document uploaded successfully!');
          return;
        }
      } catch {
        // ignore
      }
      showToast(err?.response?.data?.message || 'Document upload failed.', 'error');
    } finally {
      setUploadingPdf(false);
      if (pdfFileInputRef.current) pdfFileInputRef.current.value = '';
    }
  };

  const handleTranscriptsTextChange = (text: string) => {
    const parsed = parseTranscriptText(text);
    setActivityForm((prev) => ({
      ...prev,
      transcriptsRawText: text,
      transcripts: parsed,
    }));
  };

  const handleSrtFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      const parsed = parseTranscriptText(content);
      const rawText = parsed.map((p) => `${p.time} ${p.text}`).join('\n');
      setActivityForm((prev) => ({
        ...prev,
        transcripts: parsed,
        transcriptsRawText: rawText || content,
      }));
      showToast(`Imported ${parsed.length} transcript cues!`);
    };
    reader.readAsText(file);
    if (srtFileInputRef.current) srtFileInputRef.current.value = '';
  };

  const handleAutoGenerateTimeline = () => {
    const source =
      activityForm.documentContent ||
      activityForm.description ||
      course?.description ||
      activityForm.title ||
      '';
    const chunks = source
      .split(/\r?\n\r?\n|\.\s+/)
      .map((c) => c.trim())
      .filter((c) => c.length > 5);

    if (chunks.length === 0) {
      showToast('Add reading notes or description first to auto-generate timeline.', 'error');
      return;
    }

    const generated: TranscriptSegmentDTO[] = chunks.map((chunk, idx) => {
      const sec = idx * 25;
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return {
        time: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
        seconds: sec,
        text: chunk.endsWith('.') ? chunk : `${chunk}.`,
      };
    });

    const rawText = generated.map((g) => `${g.time} ${g.text}`).join('\n');
    setActivityForm((prev) => ({
      ...prev,
      transcripts: generated,
      transcriptsRawText: rawText,
    }));
    showToast(`Generated ${generated.length} timeline transcript cues!`);
  };

  // Open Activity Builder for "+ Add Activity"
  const handleOpenAddActivity = (initialType: ActivityType = 'LESSON') => {
    setEditingActivityId(null);
    setActivityForm({
      type: initialType,
      title: '',
      description: '',
      duration: initialType === 'CHECK' ? '10 minutes' : '15 minutes',
      isRequired: initialType === 'CHECK' || initialType === 'COMPLETION',
      lessonFormat: 'video',
      videoUrl: '',
      documentUrl: '',
      documentContent: '',
      quizPassPercentage: 80,
      quizQuestions: [DEFAULT_QUIZ_QUESTION()],
      badgeTitle: `${course?.title || 'Course'} Completion Badge`,
      badgeDescription: 'Confirms all required activities are complete',
      badgeImageUrl: '',
      published: true,
      transcripts: [],
      transcriptsRawText: '',
      transcriptCues: [],
      transcriptStatus: 'pending',
      transcriptError: '',
    });
    setActivityModalOpen(true);
  };

  // Open Activity Builder to Edit existing activity
  const handleOpenEditActivity = (act: ActivityCardDTO) => {
    setEditingActivityId(act.id);
    const rawCues = Array.isArray((act as any).transcript) && (act as any).transcript.length > 0
      ? normalizeCuesClient((act as any).transcript)
      : normalizeCuesClient(Array.isArray((act as any).transcripts) ? (act as any).transcripts : []);
    const existingTranscripts: TranscriptSegmentDTO[] = rawCues.map((c) => ({
      time: formatCueTime(c.start),
      seconds: c.start,
      text: c.text,
    }));
    const transcriptsRawText =
      existingTranscripts.length > 0
        ? existingTranscripts.map((t) => `${t.time} ${t.text}`).join('\n')
        : '';

    setActivityForm({
      type: act.type,
      title: act.title || '',
      description: (act as any).description || '',
      duration: act.duration || '15 minutes',
      isRequired: Boolean(act.isRequired),
      lessonFormat: (act as any).lessonFormat || 'video',
      videoUrl: unwrapCleanMediaUrl((act as any).videoUrl),
      documentUrl: unwrapCleanMediaUrl((act as any).documentUrl),
      documentContent: (act as any).documentContent || '',
      quizPassPercentage: (act as any).quiz?.passPercentage || 80,
      quizQuestions: (act as any).quiz?.questions?.length
        ? (act as any).quiz.questions.map((q: any) => ({
            question: q.questionText || q.question || '',
            options: q.options || ['', '', '', ''],
            correctAnswer: q.correctOptionIndex ?? q.correctAnswer ?? 0,
            explanation: q.explanation || '',
          }))
        : [DEFAULT_QUIZ_QUESTION()],
      badgeTitle: (act as any).badgeTitle || `${course?.title} Badge`,
      badgeDescription: (act as any).badgeDescription || 'Confirms all required activities are complete',
      badgeImageUrl: (act as any).badgeImageUrl || '',
      published: (act as any).published !== false,
      transcripts: existingTranscripts,
      transcriptsRawText,
      transcriptCues: rawCues,
      transcriptStatus:
        (act as any).transcriptStatus || (rawCues.length > 0 ? 'completed' : 'pending'),
      transcriptError: (act as any).transcriptError || '',
    });
    setActivityModalOpen(true);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;

    try {
      setSavingActivity(true);
      const normalizedCues = normalizeCuesClient(
        activityForm.transcriptCues && activityForm.transcriptCues.length > 0
          ? activityForm.transcriptCues
          : activityForm.transcripts
      );
      const payload: Partial<StudioActivityDTO> = {
        type: activityForm.type,
        title: activityForm.title,
        description: activityForm.description,
        duration: activityForm.duration,
        isRequired: activityForm.isRequired,
        lessonFormat: activityForm.lessonFormat,
        videoUrl: unwrapCleanMediaUrl(activityForm.videoUrl),
        documentUrl: unwrapCleanMediaUrl(activityForm.documentUrl),
        documentContent: activityForm.documentContent,
        transcript: normalizedCues,
        transcripts: normalizedCues.map((c) => ({
          time: formatCueTime(c.start),
          seconds: c.start,
          text: c.text,
        })),
        passPercentage: Number(activityForm.quizPassPercentage) || 80,
        quizQuestions: activityForm.type === 'CHECK' ? activityForm.quizQuestions : undefined,
        badgeTitle: activityForm.badgeTitle,
        badgeDescription: activityForm.badgeDescription,
        badgeImageUrl: activityForm.badgeImageUrl,
        published: activityForm.published,
      };

      if (editingActivityId) {
        await updateStudioActivity(editingActivityId, payload);
        showToast('Activity updated successfully!');
      } else {
        await createStudioActivity(course.id, {
          ...payload,
          type: activityForm.type,
          title: activityForm.title,
        });
        showToast(`Activity "${activityForm.title}" added to course!`);
      }

      setActivityModalOpen(false);
      await fetchOverview();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to save activity.', 'error');
    } finally {
      setSavingActivity(false);
    }
  };

  const handleDeleteActivity = async (actId: string, actTitle: string) => {
    if (!course) return;
    if (!window.confirm(`Are you sure you want to delete the activity "${actTitle}"?`)) {
      return;
    }
    try {
      await deleteStudioActivity(actId);
      showToast('Activity deleted.');
      await fetchOverview();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to delete activity.', 'error');
    }
  };

  const handleReorderActivity = async (fromIdx: number, direction: 'up' | 'down') => {
    if (!course) return;
    const toIdx = direction === 'up' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= course.activities.length) return;

    const list = [...course.activities];
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);

    // optimistic
    setCourse((prev) => (prev ? { ...prev, activities: list } : prev));

    try {
      const ids = list.map((a) => a.id);
      await reorderStudioActivities(course.id, ids);
      showToast('Activity order updated!');
      notifyLearningUpdated();
    } catch {
      await fetchOverview();
      showToast('Failed to update activity order.', 'error');
    }
  };

  const handleAiQuizGenerate = async () => {
    const textContent =
      activityForm.documentContent ||
      activityForm.description ||
      course?.description ||
      course?.title ||
      '';
    try {
      setGeneratingAiQuiz(true);
      const generated = await generateQuizFromContent(textContent, 3, {
        courseTitle: course?.title,
        moduleTitle: activityForm.title,
      });

      if (Array.isArray(generated) && generated.length > 0) {
        setActivityForm((prev) => ({
          ...prev,
          quizQuestions: generated.map((q: any) => ({
            question: q.questionText || q.question,
            options: q.options || ['', '', '', ''],
            correctAnswer: q.correctAnswer ?? 0,
            explanation: q.explanation || '',
          })),
        }));
        showToast(`AI generated ${generated.length} quiz questions!`);
      }
    } catch {
      showToast('Could not auto-generate quiz questions.', 'error');
    } finally {
      setGeneratingAiQuiz(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
          <div className="h-5 w-64 bg-slate-200 rounded" />
          <div className="h-52 bg-[#001D3D]/90 rounded-[28px]" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 bg-white rounded-[24px] border border-slate-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-slate-200 p-8 text-center shadow-xs">
          <h2 className="text-xl font-medium text-[#1F1F1F] mb-2">Course Not Found</h2>
          <p className="text-sm text-[#5F6368] mb-6">{error || 'Unable to load this course.'}</p>
          <button
            onClick={() => onNavigate('/courses')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#001D3D] text-white text-sm font-medium hover:bg-[#0A2D54]"
          >
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  const progressWidth = Math.max(0, Math.min(100, course.progressPercentage || 0));
  const hasStarted = course.completedActivitiesCount > 0;
  const showAdminControls = isAdmin && !isPreviewingAsStudent;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D] pb-24">
      {/* ── ADMIN STUDIO CONTROL STRIP (Admin Portal Only) ── */}
      {showAdminControls && (
        <aside aria-label="Admin Studio Controls" className="bg-[#172B4D] text-white px-4 sm:px-6 py-2.5 text-xs border-b border-slate-700 sticky top-0 z-40 shadow-sm">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold uppercase tracking-wider text-slate-100">Admin Studio Mode</span>
              <span className="text-slate-300 hidden md:inline">• Course: <strong>{course.title}</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditCourseModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit Course
              </button>

              <button
                onClick={() => handleOpenAddActivity('LESSON')}
                className="px-3.5 py-1.5 rounded-lg bg-[#004A77] hover:bg-[#003B60] text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add Activity
              </button>

              <button
                onClick={() => onNavigate(`/admin/studio?tab=courses&courseId=${course.id}`)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Open Admin Portal to manually arrange lesson cards"
              >
                <Layers className="w-3.5 h-3.5" /> Arrange Lessons in Admin Portal
              </button>

              <button
                onClick={handleToggleCoursePublish}
                className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  course.published
                    ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35 border border-emerald-500/40'
                    : 'bg-amber-500/25 text-amber-200 hover:bg-amber-500/35 border border-amber-500/40'
                }`}
              >
                {course.published ? '● Published' : '○ Draft'}
              </button>

              <button
                onClick={() => setIsPreviewingAsStudent(true)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Preview this exact page as a regular student"
              >
                <Eye className="w-3.5 h-3.5" /> Preview as Student
              </button>

              {activePathSlug && (
                <button
                  onClick={() => onNavigate(`/paths/${activePathSlug}`)}
                  className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer text-xs"
                >
                  ← Learning Path
                </button>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* ── STUDENT PREVIEW MODE BANNER ── */}
      {isAdmin && isPreviewingAsStudent && (
        <aside aria-label="Student Preview Banner" className="bg-amber-500 text-slate-900 px-4 py-2 text-xs flex items-center justify-between font-medium shadow-sm sticky top-0 z-40">
          <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-slate-900" />
              <span>Student Preview Mode: This is how regular students see this Course.</span>
            </div>
            <button
              onClick={() => setIsPreviewingAsStudent(false)}
              className="px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Exit Student View & Return to Admin Edit Mode
            </button>
          </div>
        </aside>
      )}

      {/* 1. Slim Top Breadcrumb Strip */}
      <div className="bg-[#F8FAFD] border-b border-transparent">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 min-h-12 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
          <nav className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#5F6368] min-w-0 flex-wrap sm:flex-nowrap">
            <button
              onClick={() => onNavigate('/')}
              className="p-1 rounded hover:bg-slate-200/60 text-[#1F1F1F] transition-colors shrink-0 cursor-pointer"
              aria-label="Home"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
            {activePathSlug ? (
              <button
                onClick={() => onNavigate(`/paths/${activePathSlug}`)}
                className="hover:text-[#1F1F1F] transition-colors truncate max-w-[140px] sm:max-w-xs cursor-pointer"
              >
                {course.learningPath?.title || 'Learning Path'}
              </button>
            ) : (
              <button
                onClick={() => onNavigate('/courses')}
                className="hover:text-[#1F1F1F] transition-colors shrink-0 cursor-pointer"
              >
                Courses
              </button>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
            <span className="text-[#1F1F1F] font-normal truncate max-w-[160px] sm:max-w-none">{course.title}</span>
          </nav>

          {showAdminControls && (
            <button
              onClick={() => setEditCourseModalOpen(true)}
              className="text-xs text-[#004A77] hover:underline flex items-center gap-1 font-medium cursor-pointer shrink-0"
            >
              <Edit2 className="w-3 h-3" /> Edit Course
            </button>
          )}
        </div>
      </div>

      {/* 2. Main Centered Course Container */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-2 space-y-5 sm:space-y-6">
        {bannerMessage && (
          <div className="bg-blue-50 border border-blue-200 text-[#1F1F1F] px-4 py-3 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-4">
            <span>{bannerMessage}</span>
            <button
              onClick={() => setBannerMessage(null)}
              className="text-xs font-medium text-[#004A77] hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Hero Card (InGage Navy + Lime Design System) */}
        <section className="relative">
          <IngageHeroBanner
            badgeLabel="Module"
            published={course.published}
            showPublishBadge={true}
            title={course.title}
            onEditTitle={showAdminControls ? () => setEditCourseModalOpen(true) : undefined}
            editTitleTooltip="Edit module details"
            metaPills={[
              course.duration || '30 minutes',
              course.level || 'Introductory',
              (() => {
                const rel = formatRelativeDate(course.updatedAt);
                return rel.toLowerCase().startsWith('updated') ? rel : `Updated ${rel}`;
              })(),
            ]}
            ctaLabel={
              course.isEnrolled
                ? hasStarted
                  ? 'Continue'
                  : 'Start'
                : enrolling
                ? 'Enrolling...'
                : course.isFree
                ? 'Enroll & Start'
                : `Enroll ₹${course.discountPrice || course.price}`
            }
            onCtaClick={handleEnrollOrStart}
            ctaDisabled={enrolling}
            progressPercentage={progressWidth}
            points={course.points || 10}
          />

          {/* Floating Contents Dropdown */}
          <div className="pt-3 sm:pt-5 relative z-20 w-full sm:w-auto inline-block">
            <div className="relative inline-flex items-center w-full sm:w-auto">
              <span className="absolute -top-2.5 left-4 px-1.5 bg-[#F8FAFD] text-[11px] font-normal text-[#5F6368] leading-none pointer-events-none z-10">
                Contents
              </span>
              <select
                value={selectedContentsActId}
                onChange={(e) => handleContentsChange(e.target.value)}
                aria-label="Course contents"
                className="w-full sm:w-auto min-w-0 sm:min-w-[290px] max-w-full appearance-none bg-transparent border border-[#747775] rounded-full px-4 sm:px-5 py-2 sm:py-2.5 pr-10 text-xs sm:text-sm font-normal text-[#1F1F1F] focus:outline-none focus:border-[#004A77] cursor-pointer"
              >
                <option value="overview">Overview</option>
                {course.activities.map((act, idx) => (
                  <option key={act.id} value={act.id}>
                    {idx + 1}. {act.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#444746] absolute right-4 pointer-events-none" />
            </div>
          </div>
        </section>

        {/* Description + Earn a badge today */}
        <div className="space-y-3 pt-1 max-w-4xl text-xs sm:text-sm text-[#3C4043] leading-relaxed">
          <p>{course.description}</p>
          <p className="font-normal text-[#1F1F1F]">
            {course.badgeClaimed && course.certificate ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <Award className="w-4 h-4" />
                Badge earned! ({course.certificate.certificateNumber})
              </span>
            ) : (
              'Earn a badge today!'
            )}
          </p>
        </div>

        {/* Toolbar Row: Send feedback + Segmented Grid / List + Admin "+ Add Activity" */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#5F6368]">
            {course.completedRequiredCount}/{course.totalRequiredCount} required activities complete
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-start sm:justify-end">
            {/* Direct "+ Add Activity" Button for Admin */}
            {showAdminControls && (
              <button
                type="button"
                onClick={() => handleOpenAddActivity('LESSON')}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#8CC63F] hover:bg-[#7BB332] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Activity</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleFeedbackClick}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#1F1F1F] transition-colors cursor-pointer shadow-2xs"
            >
              <PencilFeedbackIcon className="w-3.5 h-3.5 text-[#444746]" />
              <span>Send feedback</span>
            </button>

            {/* Segmented Grid / List */}
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0A2246] text-white shadow-2xs'
                    : 'bg-white border border-slate-300 text-[#0A2246] hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#0A2246] text-white shadow-2xs'
                    : 'bg-white border border-slate-300 text-[#0A2246] hover:bg-slate-50'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
          </div>
        </div>

        {/* Activities Cards Grid / List with In-Place Admin Controls */}
        {course.activities.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E0E2E5] p-12 text-center text-sm text-[#5F6368] space-y-4">
            <p>No activities have been added to this course yet.</p>
            {showAdminControls && (
              <button
                onClick={() => handleOpenAddActivity('LESSON')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#004A77] text-white text-xs font-medium shadow-xs hover:bg-[#003B60] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add First Activity
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {course.activities.map((act, idx) => {
              const isDone = Boolean(act.completed || act.badgeClaimed);
              const ribbonLabel =
                act.type === 'CHECK'
                  ? 'QUIZ'
                  : act.type === 'COMPLETION'
                  ? 'BADGE'
                  : act.type === 'SURVEY'
                  ? 'SURVEY'
                  : 'LESSON';
              const pillLabel =
                act.type === 'CHECK'
                  ? 'Check'
                  : act.type === 'COMPLETION'
                  ? 'Completion'
                  : act.type === 'SURVEY'
                  ? 'Survey'
                  : 'Lesson';
              const cardKind =
                act.type === 'CHECK'
                  ? 'quiz'
                  : act.type === 'COMPLETION'
                  ? 'completion'
                  : act.type === 'SURVEY'
                  ? 'survey'
                  : 'lesson';

              return (
                <IngageFolderCard
                  key={act.id}
                  index={idx}
                  ribbonLabel={ribbonLabel}
                  pillLabel={pillLabel}
                  title={act.type === 'COMPLETION' ? act.title || 'Completion Badge' : act.title}
                  duration={act.duration || (act.type === 'COMPLETION' ? 'Badge' : '10 min')}
                  progressPercentage={isDone ? 100 : 0}
                  showProgressBar={act.type === 'LESSON'}
                  completed={isDone}
                  requiredBadge={Boolean(act.isRequired || act.type === 'CHECK')}
                  cardKind={cardKind}
                  onClick={() => handleOpenActivity(act)}
                  showAdminControls={showAdminControls}
                  onEdit={() => handleOpenEditActivity(act)}
                  onDelete={() => handleDeleteActivity(act.id, act.title)}
                  editTooltip="Edit Activity"
                  deleteTooltip="Delete Activity"
                />
              );
            })}

            {/* Dashed "+ Add Activity" Card for Admin */}
            {showAdminControls && (
              <IngageAddFolderCard
                title="Add Activity"
                subtitle="Add a Lesson, Required Quiz, Completion Badge, or Survey"
                onClick={() => handleOpenAddActivity('LESSON')}
              />
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {course.activities.map((act, idx) => (
              <article
                key={act.id}
                onClick={() => handleOpenActivity(act)}
                className="group relative cursor-pointer bg-white rounded-[20px] border border-[#E0E2E5] p-5 hover:shadow-md hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#1F1F1F] font-normal">
                      <span className="w-2 h-2 rounded-full bg-[#1F1F1F]" />
                      <span>{act.type} {idx + 1}</span>
                    </span>
                    {act.isRequired && (
                      <span className="px-2 py-0.5 rounded-full bg-[#CBF0CC] text-[#0F5B28] text-[11px] font-medium">
                        Required
                      </span>
                    )}
                    {act.completed && (
                      <span className="text-emerald-700 font-medium">• Completed</span>
                    )}
                  </div>
                  <h3 className="font-medium text-base text-[#1F1F1F] group-hover:text-[#004A77] truncate">
                    {act.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {showAdminControls && (
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditActivity(act)}
                        className="p-1.5 text-slate-500 hover:text-[#004A77] cursor-pointer"
                        title="Edit Activity"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteActivity(act.id, act.title)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Delete Activity"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {act.completed ? (
                    <span
                      className="w-9 h-9 rounded-full bg-[#188038] text-white flex items-center justify-center shadow-xs transition-transform transform hover:scale-105"
                      title="Completed ✓"
                    >
                      <Check className="w-5 h-5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-[#C2E7FF] text-[#001D35] group-hover:bg-[#004A77] group-hover:text-white flex items-center justify-center transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </article>
            ))}

            {showAdminControls && (
              <button
                type="button"
                onClick={() => handleOpenAddActivity('LESSON')}
                className="w-full py-4 rounded-[20px] border-2 border-dashed border-[#004A77]/40 hover:border-[#004A77] bg-white/60 hover:bg-[#DCEEFF]/30 flex items-center justify-center gap-2 text-xs font-medium text-[#001D35] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Activity to this Course</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── MODAL 1: EDIT COURSE DETAILS (ADMIN ONLY) ── */}
      {editCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#172B4D]">Edit Course Details</h3>
                <p className="text-xs text-slate-500">Update duration, level, points, objectives and thumbnail</p>
              </div>
              <button
                onClick={() => setEditCourseModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Course Title *</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Level</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77] bg-white cursor-pointer"
                  >
                    <option value="Introductory">Introductory</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Points</label>
                  <input
                    type="number"
                    value={courseForm.points}
                    onChange={(e) => setCourseForm({ ...courseForm, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Instructor Name</label>
                <input
                  type="text"
                  value={courseForm.instructorName}
                  onChange={(e) => setCourseForm({ ...courseForm, instructorName: e.target.value })}
                  placeholder="e.g. Dr. Jane Smith"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              {/* Thumbnail Upload */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Thumbnail Image</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    ref={thumbnailInputRef}
                    onChange={handleCourseThumbnailUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia ? 'Uploading...' : 'Upload Thumbnail'}</span>
                  </button>
                  {courseForm.thumbnail && (
                    <img
                      src={courseForm.thumbnail}
                      alt="Thumbnail"
                      className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Learning Objectives (1 per line)</label>
                <textarea
                  rows={2}
                  value={courseForm.objectivesText}
                  onChange={(e) => setCourseForm({ ...courseForm, objectivesText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={courseForm.published}
                    onChange={(e) => setCourseForm({ ...courseForm, published: e.target.checked })}
                    className="w-4 h-4 accent-[#004A77] rounded"
                  />
                  <span className="font-semibold text-slate-800">Publish Course</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditCourseModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCourse}
                    className="px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {savingCourse ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: ACTIVITY BUILDER (ADMIN ONLY) ── */}
      {activityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#172B4D]">
                  {editingActivityId ? 'Edit Activity' : 'Add Activity to Course'}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure Lesson, Check Quiz, Completion Badge, or Course Survey
                </p>
              </div>
              <button
                onClick={() => setActivityModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Activity Type Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
              {[
                { type: 'LESSON' as ActivityType, label: 'Lesson', icon: PlayCircle },
                { type: 'CHECK' as ActivityType, label: 'Check (Quiz)', icon: CheckCircle2 },
                { type: 'COMPLETION' as ActivityType, label: 'Completion', icon: Award },
                { type: 'SURVEY' as ActivityType, label: 'Survey', icon: MessageSquare },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = activityForm.type === tab.type;
                return (
                  <button
                    key={tab.type}
                    type="button"
                    onClick={() => setActivityForm((prev) => ({ ...prev, type: tab.type }))}
                    className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#004A77] bg-[#DCEEFF]/40 text-[#004A77] shadow-2xs font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSaveActivity} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Activity Title *</label>
                <input
                  type="text"
                  required
                  value={activityForm.title}
                  onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                  placeholder={
                    activityForm.type === 'LESSON'
                      ? 'e.g. Introduction to Syntax'
                      : activityForm.type === 'CHECK'
                      ? 'e.g. Knowledge Check: Quiz'
                      : activityForm.type === 'COMPLETION'
                      ? 'e.g. Course Completion'
                      : 'Course Feedback Survey'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={activityForm.description}
                  onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              {/* SPECIFIC FIELDS FOR TYPE 1: LESSON */}
              {activityForm.type === 'LESSON' && (
                <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Lesson Format</label>
                      <select
                        value={activityForm.lessonFormat}
                        onChange={(e) =>
                          setActivityForm({ ...activityForm, lessonFormat: e.target.value as LessonFormat })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      >
                        <option value="video">Video Stream</option>
                        <option value="pdf">Document / PDF</option>
                        <option value="notes">Reading Notes</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">Duration</label>
                      <input
                        type="text"
                        value={activityForm.duration}
                        onChange={(e) => setActivityForm({ ...activityForm, duration: e.target.value })}
                        placeholder="15 minutes"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                    </div>
                  </div>

                  {activityForm.lessonFormat === 'video' && (
                    <div className="space-y-3 p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-blue-600" />
                          <span>Video Source / Cloudinary Stream</span>
                        </label>
                        <span className="text-[11px] text-slate-500 font-normal">
                          Local device video or stream URL
                        </span>
                      </div>

                      {/* Video URL Input + Upload Local Video Button */}
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <input
                              type="text"
                              value={activityForm.videoUrl}
                              onChange={(e) => setActivityForm({ ...activityForm, videoUrl: e.target.value })}
                              placeholder="https://res.cloudinary.com/... or YouTube URL"
                              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {activityForm.videoUrl && (
                              <span className="absolute right-3 top-2 text-xs text-emerald-600 font-medium flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Ready
                              </span>
                            )}
                          </div>

                          {/* Hidden File Input for Device Video Upload */}
                          <input
                            ref={videoFileInputRef}
                            type="file"
                            accept="video/mp4,video/webm,video/ogg,video/quicktime,video/*"
                            className="hidden"
                            onChange={handleVideoFileUpload}
                          />

                          {/* Upload Local Video + Cancel / Remove Buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={uploadingVideo}
                              onClick={() => videoFileInputRef.current?.click()}
                              className="px-4 py-2 rounded-xl bg-[#004A77] hover:bg-[#00385A] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {uploadingVideo ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Uploading {videoUploadProgress}%...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>Upload Video from Device</span>
                                </>
                              )}
                            </button>

                            {uploadingVideo && (
                              <button
                                type="button"
                                onClick={handleCancelVideoUpload}
                                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                            )}

                            {!uploadingVideo && activityForm.videoUrl && (
                              <button
                                type="button"
                                title="Delete video from lesson & Cloudinary"
                                onClick={async () => {
                                  const urlToDelete = activityForm.videoUrl;
                                  setActivityForm((prev) => ({
                                    ...prev,
                                    videoUrl: '',
                                    transcriptCues: [],
                                    transcripts: [],
                                    transcriptsRawText: '',
                                    transcriptStatus: 'pending',
                                    transcriptError: '',
                                  }));
                                  try {
                                    await deleteCloudinaryAssetByUrl(urlToDelete);
                                    showToast('Video removed from lesson and Cloudinary.');
                                  } catch {
                                    showToast('Video removed from lesson.');
                                  }
                                }}
                                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Progress Bar when uploading */}
                        {uploadingVideo && (
                          <div className="space-y-1.5 pt-1">
                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${videoUploadProgress}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[11px] text-slate-500">
                              <span>Uploading device video to secure cloud storage...</span>
                              <span className="font-semibold text-blue-600">{videoUploadProgress}%</span>
                            </div>
                            {uploadSlowNotice && (
                              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-amber-600" />
                                <span>
                                  This process may take some time for larger videos or slower connections. Please wait and keep this window open.
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Anti-Download & Anti-Screen-Record DRM Notice */}
                        <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-800 text-xs">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            <strong>DRM & Anti-Screen-Record:</strong> Video will be protected with dynamic student watermarking, right-click blocking, and screen recording/blur privacy shield.
                          </span>
                        </div>

                        {/* Video Preview if URL exists */}
                        {activityForm.videoUrl && (
                          <div className="mt-1 p-2 rounded-xl bg-slate-900 overflow-hidden max-h-40 flex items-center justify-center relative">
                            <video
                              src={activityForm.videoUrl}
                              controls
                              controlsList="nodownload"
                              className="max-h-36 w-auto rounded-lg"
                            />
                          </div>
                        )}
                      </div>

                      {/* Structured Admin Cue Editor + VTT/SRT Importer */}
                      <div className="pt-3 border-t border-blue-200/60 space-y-2.5">
                        <AdminTranscriptEditor
                          videoId={editingActivityId}
                          videoUrl={activityForm.videoUrl}
                          videoType={activityForm.videoUrl?.includes('youtu') ? 'youtube' : 'upload'}
                          cues={
                            activityForm.transcriptCues && activityForm.transcriptCues.length > 0
                              ? activityForm.transcriptCues
                              : (activityForm.transcripts || []).map((t) => ({
                                  start: Number(t.seconds || 0),
                                  text: String(t.text || ''),
                                }))
                          }
                          transcriptStatus={activityForm.transcriptStatus}
                          transcriptError={activityForm.transcriptError}
                          onChange={(cues) => {
                            const legacy = cues.map((c) => ({
                              time: formatCueTime(c.start),
                              seconds: c.start,
                              text: c.text,
                            }));
                            setActivityForm((prev) => ({
                              ...prev,
                              transcriptCues: cues,
                              transcripts: legacy,
                              transcriptsRawText: legacy.map((l) => `${l.time} ${l.text}`).join('\n'),
                            }));
                          }}
                          onStatusChange={(st, errMsg) =>
                            setActivityForm((prev) => ({
                              ...prev,
                              transcriptStatus: st,
                              transcriptError: errMsg || '',
                            }))
                          }
                          onNotify={(msg, type) => showToast(msg, type === 'error' ? 'error' : 'success')}
                        />
                      </div>
                    </div>
                  )}

                  {activityForm.lessonFormat === 'pdf' && (
                    <div className="space-y-3 p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <span>PDF / PPT Document Source</span>
                        </label>
                        <span className="text-[11px] text-slate-500 font-normal">
                          Local device PDF/PPT or document URL
                        </span>
                      </div>

                      <input
                        ref={pdfFileInputRef}
                        type="file"
                        accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                        className="hidden"
                        onChange={handlePdfFileUpload}
                      />

                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={activityForm.documentUrl}
                            onChange={(e) =>
                              setActivityForm({
                                ...activityForm,
                                documentUrl: unwrapCleanMediaUrl(e.target.value),
                              })
                            }
                            placeholder="https://res.cloudinary.com/.../slides.pdf"
                            className="w-full px-3.5 py-2 pr-20 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          {activityForm.documentUrl && (
                            <span className="absolute right-3 top-2 text-xs text-emerald-600 font-medium flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Ready
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={uploadingPdf}
                            onClick={() => pdfFileInputRef.current?.click()}
                            className="px-4 py-2 rounded-xl bg-[#004A77] hover:bg-[#00385A] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {uploadingPdf ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload PDF / PPT</span>
                              </>
                            )}
                          </button>

                          {!uploadingPdf && activityForm.documentUrl && (
                            <button
                              type="button"
                              title="Delete document from lesson & Cloudinary"
                              onClick={async () => {
                                const urlToDelete = activityForm.documentUrl;
                                setActivityForm((prev) => ({ ...prev, documentUrl: '' }));
                                try {
                                  await deleteCloudinaryAssetByUrl(urlToDelete);
                                  showToast('Document removed from lesson and Cloudinary.');
                                } catch {
                                  showToast('Document removed from lesson.');
                                }
                              }}
                              className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition-colors shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Reading Notes / Content</label>
                    <textarea
                      rows={3}
                      value={activityForm.documentContent}
                      onChange={(e) => setActivityForm({ ...activityForm, documentContent: e.target.value })}
                      placeholder="Add key takeaways, code examples, or lecture transcript notes..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              )}

              {/* SPECIFIC FIELDS FOR TYPE 2: CHECK (QUIZ) */}
              {activityForm.type === 'CHECK' && (
                <div className="space-y-4 bg-purple-50/50 p-4 rounded-2xl border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <label className="font-semibold text-slate-700">Passing Score %:</label>
                      <input
                        type="number"
                        min="10"
                        max="100"
                        value={activityForm.quizPassPercentage}
                        onChange={(e) =>
                          setActivityForm({ ...activityForm, quizPassPercentage: Number(e.target.value) })
                        }
                        className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>

                    {/* AI Generator Button */}
                    <button
                      type="button"
                      disabled={generatingAiQuiz}
                      onClick={handleAiQuizGenerate}
                      className="px-3.5 py-1.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{generatingAiQuiz ? 'Generating...' : 'AI Generate Questions'}</span>
                    </button>
                  </div>

                  {/* Question Builder */}
                  <div className="space-y-4 pt-2">
                    {activityForm.quizQuestions.map((q, qIdx) => (
                      <div key={qIdx} className="p-3.5 bg-white rounded-xl border border-purple-100 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-purple-900">Question #{qIdx + 1}</span>
                          {activityForm.quizQuestions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const list = [...activityForm.quizQuestions];
                                list.splice(qIdx, 1);
                                setActivityForm({ ...activityForm, quizQuestions: list });
                              }}
                              className="text-red-500 hover:underline text-xs cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <input
                          type="text"
                          required
                          value={q.question}
                          onChange={(e) => {
                            const list = [...activityForm.quizQuestions];
                            list[qIdx].question = e.target.value;
                            setActivityForm({ ...activityForm, quizQuestions: list });
                          }}
                          placeholder="e.g. What is the process of forward diffusion?"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />

                        <div className="space-y-1.5 pl-2 text-xs">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct_${qIdx}`}
                                checked={q.correctAnswer === optIdx}
                                onChange={() => {
                                  const list = [...activityForm.quizQuestions];
                                  list[qIdx].correctAnswer = optIdx;
                                  setActivityForm({ ...activityForm, quizQuestions: list });
                                }}
                                className="accent-purple-600 cursor-pointer"
                                title="Mark as correct answer"
                              />
                              <input
                                type="text"
                                required
                                value={opt}
                                onChange={(e) => {
                                  const list = [...activityForm.quizQuestions];
                                  list[qIdx].options[optIdx] = e.target.value;
                                  setActivityForm({ ...activityForm, quizQuestions: list });
                                }}
                                placeholder={`Option ${optIdx + 1}`}
                                className="flex-1 px-2.5 py-1 rounded border border-slate-200 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setActivityForm({
                          ...activityForm,
                          quizQuestions: [...activityForm.quizQuestions, DEFAULT_QUIZ_QUESTION()],
                        })
                      }
                      className="px-3 py-1.5 rounded-full border border-purple-300 text-purple-700 bg-white hover:bg-purple-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Another Question</span>
                    </button>
                  </div>
                </div>
              )}

              {/* SPECIFIC FIELDS FOR TYPE 3: COMPLETION (BADGE) */}
              {activityForm.type === 'COMPLETION' && (
                <div className="space-y-4 bg-amber-50/50 p-4 rounded-2xl border border-amber-200">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Badge Title</label>
                    <input
                      type="text"
                      value={activityForm.badgeTitle}
                      onChange={(e) => setActivityForm({ ...activityForm, badgeTitle: e.target.value })}
                      placeholder="e.g. C++ Programming Specialist Skill Badge"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Badge Description / Requirements</label>
                    <textarea
                      rows={2}
                      value={activityForm.badgeDescription}
                      onChange={(e) => setActivityForm({ ...activityForm, badgeDescription: e.target.value })}
                      placeholder="Awarded for successfully completing all required video lessons and knowledge checks..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </div>

                  {/* Live Badge Preview Card */}
                  <div className="p-4 rounded-xl border border-amber-300 bg-white flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center shrink-0">
                      <Check className="w-7 h-7 stroke-[2.5]" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[10px] uppercase font-bold text-amber-700">Completion Credential</div>
                      <div className="font-semibold text-xs text-slate-900">{activityForm.badgeTitle || 'Course Badge'}</div>
                      <div className="text-[11px] text-slate-500">Unlocks automatically upon completion of required lessons and quizzes.</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Status & Options */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={activityForm.isRequired}
                      onChange={(e) => setActivityForm({ ...activityForm, isRequired: e.target.checked })}
                      className="w-4 h-4 accent-[#004A77] rounded"
                    />
                    <span className="font-medium text-slate-700 text-xs">Required for Course Completion</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={activityForm.published}
                      onChange={(e) => setActivityForm({ ...activityForm, published: e.target.checked })}
                      className="w-4 h-4 accent-[#004A77] rounded"
                    />
                    <span className="font-medium text-slate-700 text-xs">Published</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActivityModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingActivity}
                    className="px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {savingActivity ? 'Saving...' : editingActivityId ? 'Update Activity' : 'Save Activity'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseOverviewPage;
