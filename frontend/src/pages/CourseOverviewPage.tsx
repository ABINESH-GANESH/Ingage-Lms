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
import { uploadCourseVideo, uploadCourseDocument } from '../services/cloudinaryService';
import { generateQuizFromContent } from '../api/aiApi';
import { AdminTranscriptEditor } from '../components/learning/AdminTranscriptEditor';
import { formatCueTime, normalizeCuesClient, parseSubtitleTextClient } from '../api/videoTranscriptApi';
import { useAppSelector } from '../store/hooks';
import { CHAMFER_OCTAGON_CLIP, ChamferCornerBrackets } from '../components/scifi-grid/OctagonCard';
import { useToast } from '../components/toast/useToast.js';
import {
  FourPetalGlyph,
  GoogleSkillsFloralBadge,
  PencilFeedbackIcon,
} from './LearningPathPage';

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
  });

  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);
  const badgeImageInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const srtFileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    globalShowToast(text, { type });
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

    try {
      setUploadingVideo(true);
      setVideoUploadProgress(15);
      const res = await uploadCourseVideo(file, (p) => setVideoUploadProgress(Math.max(15, p)));
      const finalUrl = res.secure_url || res.url;
      if (!finalUrl) {
        throw new Error('Upload did not return a valid video URL.');
      }
      setActivityForm((prev) => ({
        ...prev,
        videoUrl: finalUrl,
      }));
      showToast('Video uploaded successfully from device!');
    } catch (err: any) {
      // Fallback to uploadMediaFile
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
      showToast(err?.response?.data?.message || err?.message || 'Video upload failed. Check your file format.', 'error');
    } finally {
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
      const finalUrl = res.secure_url || res.url;
      setActivityForm((prev) => ({
        ...prev,
        documentUrl: finalUrl,
      }));
      showToast('PDF document uploaded successfully!');
    } catch (err: any) {
      try {
        const fb = await uploadMediaFile(file, 'document');
        const fbUrl = fb.secure_url || fb.url || fb.fileUrl;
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
      videoUrl: (act as any).videoUrl || '',
      documentUrl: (act as any).documentUrl || '',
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
    });
    setActivityModalOpen(true);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;

    try {
      setSavingActivity(true);
      const normalizedCues = normalizeCuesClient(activityForm.transcripts);
      const payload: Partial<StudioActivityDTO> = {
        type: activityForm.type,
        title: activityForm.title,
        description: activityForm.description,
        duration: activityForm.duration,
        isRequired: activityForm.isRequired,
        lessonFormat: activityForm.lessonFormat,
        videoUrl: activityForm.videoUrl,
        documentUrl: activityForm.documentUrl,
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
      <div className="min-h-screen bg-[#F8FAFD] py-10 px-4 sm:px-6 lg:px-8">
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
      <div className="min-h-screen bg-[#F8FAFD] flex items-center justify-center px-4">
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
    <div className="min-h-screen bg-[#F8FAFD] text-[#1F1F1F] pb-24">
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
                <Plus className="w-3.5 h-3.5" /> + Add Activity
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

        {/* Hero Card using user's Template (3D Ruby Glass Flower + Glowing Orbit Ring) */}
        <section className="relative">
          <div
            className="relative text-white rounded-[22px] sm:rounded-[28px] px-4 sm:px-9 pt-5 sm:pt-7 pb-6 sm:pb-9 shadow-2xl overflow-hidden border border-red-500/20"
            style={{
              backgroundColor: '#150307',
              backgroundImage: `url('/hero-banner-template.jpg')`,
              backgroundSize: 'cover',
              backgroundPosition: 'right center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {/* Gradient mask to gracefully blend the left side for crisp responsive text and glassmorphic pills */}
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#140306] via-[#140306]/80 to-transparent pointer-events-none"
              aria-hidden="true"
            />

            {/* Ambient Bokeh Orbs matching template */}
            <div className="absolute top-1/4 left-1/3 w-32 h-32 rounded-full bg-red-600/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-8 right-1/4 w-40 h-40 rounded-full bg-amber-600/15 blur-3xl pointer-events-none" />

            {/* Right Ambient 3D Glass Ruby Flower with Orbital Ring (matching template) */}
            <div className="absolute right-4 sm:right-10 top-1/2 -translate-y-1/2 pointer-events-none select-none hidden md:block">
              <div className="relative w-36 h-36 lg:w-44 lg:h-44 flex items-center justify-center">
                {/* Soft ambient radial red glow */}
                <div className="absolute inset-0 rounded-full bg-red-600/30 blur-2xl" />
                
                {/* Tilted Glowing Orbital Ring */}
                <div
                  className="absolute inset-2 rounded-full border border-red-400/40 shadow-[0_0_15px_rgba(239,68,68,0.4)]"
                  style={{
                    transform: 'rotate(-25deg) scaleY(0.45)',
                  }}
                />

                {/* 3D Translucent Ruby Glass Clover */}
                <svg viewBox="0 0 100 100" className="w-24 h-24 lg:w-28 lg:h-28 drop-shadow-[0_10px_25px_rgba(220,38,38,0.6)]">
                  <defs>
                    <radialGradient id="rubyGlowCourse" cx="50%" cy="40%" r="60%">
                      <stop offset="0%" stopColor="#ff4d6d" stopOpacity="0.95" />
                      <stop offset="60%" stopColor="#c9184a" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#590d22" stopOpacity="0.75" />
                    </radialGradient>
                    <linearGradient id="rubyHighlightCourse" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="#ff758f" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#800f2f" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>
                  {/* 4 Petals forming glass crystal clover */}
                  <path
                    d="M 50 15 C 38 15 32 26 40 38 C 28 30 17 36 17 48 C 17 60 28 66 40 58 C 32 70 38 81 50 81 C 62 81 68 70 60 58 C 72 66 83 60 83 48 C 83 36 72 30 60 38 C 68 26 62 15 50 15 Z"
                    fill="url(#rubyGlowCourse)"
                    stroke="url(#rubyHighlightCourse)"
                    strokeWidth="1.5"
                  />
                  {/* Center 4-Point Diamond Flare */}
                  <polygon
                    points="50,42 53,48 59,50 53,52 50,58 47,52 41,50 47,48"
                    fill="#ffffff"
                    opacity="0.9"
                  />
                </svg>
              </div>
            </div>

            <div className="relative z-10 max-w-2xl space-y-3 sm:space-y-3.5">
              {/* Type Tag + Admin Edit Badge */}
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100 text-xs font-medium backdrop-blur-md shadow-2xs">
                  <FourPetalGlyph className="w-3 h-3 text-rose-300" />
                  <span>Course</span>
                </div>

                {showAdminControls && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                      course.published
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                    }`}
                  >
                    {course.published ? 'Published' : 'Draft'}
                  </span>
                )}
              </div>

              {/* Title + Direct Admin Pencil Icon */}
              <div className="flex items-center gap-2 sm:gap-3">
                <h1 className="text-xl sm:text-3xl font-medium tracking-tight text-white leading-tight">
                  {course.title}
                </h1>
                {showAdminControls && (
                  <button
                    onClick={() => setEditCourseModalOpen(true)}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                    title="Edit course details"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Metadata Pills Row (matching template glass pills) */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5 text-xs">
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  {course.duration || '30 minutes'}
                </span>
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  {course.level || 'Introductory'}
                </span>
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  Updated {formatRelativeDate(course.updatedAt)}
                </span>
              </div>
            </div>

            {/* Bottom Row: Unified Capsule matching template (Start button + glowing red/amber progress bar + star box) */}
            <div className="relative z-10 mt-6 sm:mt-8 rounded-full border border-red-500/30 bg-black/60 backdrop-blur-md p-1.5 sm:p-2 flex items-center gap-2 sm:gap-3 shadow-inner max-w-full">
              <button
                onClick={handleEnrollOrStart}
                disabled={enrolling}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-1.5 sm:py-2 rounded-full bg-white text-[#150307] hover:bg-slate-100 text-xs sm:text-sm font-semibold shadow-md transition-all shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <ArrowRight className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-[#150307]" />
                <span>
                  {course.isEnrolled
                    ? hasStarted
                      ? 'Continue'
                      : 'Start'
                    : enrolling
                    ? 'Enrolling...'
                    : course.isFree
                    ? 'Enroll & Start'
                    : `Enroll ₹${course.discountPrice || course.price}`}
                </span>
              </button>

              {/* Glowing Neon Red Progress Track */}
              <div
                className="flex-1 h-2 rounded-full bg-black/60 border border-white/5 overflow-hidden relative min-w-[40px] sm:min-w-[60px]"
                title={`${course.progressPercentage}% (${course.completedActivitiesCount}/${course.totalActivitiesCount})`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 shadow-[0_0_12px_rgba(244,63,94,0.9)] transition-all duration-500"
                  style={{ width: `${Math.max(progressWidth, hasStarted ? 5 : 0)}%` }}
                />
              </div>

              {/* Glass Star Points Box (matching template) */}
              <div
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/5 border border-white/10 text-white text-[11px] sm:text-xs font-semibold shrink-0 backdrop-blur-md"
                title={`${course.points || 10} points`}
              >
                <Star className="w-3 sm:w-3.5 h-3 sm:h-3.5 fill-[#FBBC04] text-[#FBBC04] drop-shadow-[0_0_4px_rgba(251,188,4,0.8)]" />
                <span className="font-semibold text-white">{course.points || 10}</span>
              </div>
            </div>
          </div>

          {/* Bottom-right 4-pointed Sparkle Star matching template */}
          <div className="hidden sm:block absolute -bottom-3 right-6 text-slate-300 opacity-90 select-none pointer-events-none">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-slate-300 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]">
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
          </div>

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
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Activity</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleFeedbackClick}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-[#747775]/50 bg-white hover:bg-slate-50 text-xs font-medium text-[#1F1F1F] transition-colors cursor-pointer shadow-2xs"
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
                    ? 'bg-[#004A77] text-white shadow-2xs'
                    : 'bg-[#C2E7FF] text-[#001D35] hover:bg-[#B3DCF7]'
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
                    ? 'bg-[#004A77] text-white shadow-2xs'
                    : 'bg-[#C2E7FF] text-[#001D35] hover:bg-[#B3DCF7]'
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
              // Discreet Admin controls overlay for cards (Edit/Delete only on hover; manual reordering in Admin Portal)
              const adminOverlay = showAdminControls ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1 bg-[#090D1A]/95 backdrop-blur-md border border-purple-500/40 rounded-full px-2 py-0.5 shadow-[0_0_8px_rgba(168,85,247,0.3)] opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenEditActivity(act)}
                    className="p-1 text-slate-300 hover:text-purple-300 transition-colors cursor-pointer"
                    title="Edit Activity"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteActivity(act.id, act.title)}
                    className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                    title="Delete Activity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : null;

              // COMPLETION CARD: Centered layout with big checkmark icon
              if (act.type === 'COMPLETION') {
                const isDone = act.completed || act.badgeClaimed;
                return (
                  <article
                    key={act.id}
                    onClick={() => handleOpenActivity(act)}
                    style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                    className="group relative p-[1.5px] bg-gradient-to-br from-purple-500/80 via-fuchsia-500/40 to-cyan-400/70 hover:from-purple-400 hover:via-fuchsia-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer filter drop-shadow-[0_4px_16px_rgba(168,85,247,0.35)] hover:drop-shadow-[0_8px_24px_rgba(192,132,252,0.55)] min-h-[200px]"
                  >
                    <div
                      style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                      className="relative w-full h-full bg-[#080C18]/95 backdrop-blur-xl bg-gradient-to-b from-[#10172B]/95 via-[#080C18]/98 to-[#04060E]/95 p-6 flex flex-col items-center justify-center text-center space-y-3 transition-colors overflow-hidden"
                    >
                      {/* Ambient hover glows */}
                      <div className="absolute -top-12 -left-12 w-36 h-36 bg-purple-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/25 transition-all duration-500" />
                      <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-cyan-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/25 transition-all duration-500" />

                      <ChamferCornerBrackets />
                      {adminOverlay}

                      <div
                        className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                          isDone
                            ? 'bg-gradient-to-br from-emerald-500/20 to-teal-500/30 border border-emerald-400/60 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
                            : 'bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-400/50 text-cyan-300 shadow-[0_0_16px_rgba(168,85,247,0.3)]'
                        }`}
                      >
                        <Check className="w-8 h-8 stroke-[2.5]" />
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-[18px] font-semibold text-slate-100 tracking-wide">Completion</h3>
                        <p className="text-xs text-slate-400 max-w-[210px] leading-relaxed">
                          {isDone
                            ? 'All required activities complete • Badge Earned'
                            : 'Confirms all required activities are complete'}
                        </p>
                      </div>

                      {/* Bottom-Right Automatic Completion Tick */}
                      {isDone && (
                        <div
                          className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 flex items-center justify-center shadow-[0_0_14px_rgba(16,185,129,0.6)] transition-transform transform hover:scale-110"
                          title="Completion Badge Claimed ✓"
                        >
                          <Check className="w-5 h-5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                  </article>
                );
              }

              // CHECK CARD: Tag "● Check" + "Required" badge + Title
              if (act.type === 'CHECK') {
                return (
                  <article
                    key={act.id}
                    onClick={() => handleOpenActivity(act)}
                    style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                    className="group relative p-[1.5px] bg-gradient-to-br from-purple-500/80 via-fuchsia-500/40 to-cyan-400/70 hover:from-purple-400 hover:via-fuchsia-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer filter drop-shadow-[0_4px_16px_rgba(168,85,247,0.35)] hover:drop-shadow-[0_8px_24px_rgba(192,132,252,0.55)] min-h-[200px]"
                  >
                    <div
                      style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                      className="relative w-full h-full bg-[#080C18]/95 backdrop-blur-xl bg-gradient-to-b from-[#10172B]/95 via-[#080C18]/98 to-[#04060E]/95 p-6 flex flex-col justify-between transition-colors overflow-hidden"
                    >
                      {/* Ambient hover glows */}
                      <div className="absolute -top-12 -left-12 w-36 h-36 bg-purple-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/25 transition-all duration-500" />
                      <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-cyan-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/25 transition-all duration-500" />

                      <ChamferCornerBrackets />
                      {adminOverlay}

                      <div className="space-y-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1138]/80 border border-purple-500/50 text-purple-200 text-xs font-medium shadow-[0_0_10px_rgba(168,85,247,0.25)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc]" />
                            <span>Check</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#062438]/80 border border-cyan-500/50 text-cyan-300 text-[11px] font-medium shadow-[0_0_10px_rgba(6,182,212,0.25)]">
                            Required
                          </span>
                          {act.completed && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#06291C]/80 border border-emerald-500/50 text-emerald-300 text-[11px] font-medium shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                              Completed ✓
                            </span>
                          )}
                        </div>
                        <h3 className="text-[18px] font-semibold text-slate-100 group-hover:text-purple-200 transition-colors leading-snug line-clamp-2 mt-2 tracking-tight">
                          {act.title}
                        </h3>
                      </div>

                      {/* Bottom Row with Duration and Bottom-Right Automatic Completion Tick */}
                      <div className="pt-4 flex items-center justify-between mt-auto">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-300/90 font-mono">
                          <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{act.duration || '10 min'}</span>
                        </span>

                        {act.completed ? (
                          <div
                            className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 flex items-center justify-center shadow-[0_0_14px_rgba(16,185,129,0.6)] transition-transform transform hover:scale-110"
                            title="Check Completed ✓"
                          >
                            <Check className="w-5 h-5 stroke-[3]" />
                          </div>
                        ) : (
                          <span className="w-9 h-9 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300 group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-cyan-600 group-hover:text-white group-hover:border-transparent group-hover:shadow-[0_0_14px_rgba(168,85,247,0.7)] flex items-center justify-center transition-all">
                            <ArrowRight className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              }

              // LESSON or SURVEY CARD
              return (
                <article
                  key={act.id}
                  onClick={() => handleOpenActivity(act)}
                  style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                  className="group relative p-[1.5px] bg-gradient-to-br from-purple-500/80 via-fuchsia-500/40 to-cyan-400/70 hover:from-purple-400 hover:via-fuchsia-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer filter drop-shadow-[0_4px_16px_rgba(168,85,247,0.35)] hover:drop-shadow-[0_8px_24px_rgba(192,132,252,0.55)] min-h-[200px]"
                >
                  <div
                    style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                    className="relative w-full h-full bg-[#080C18]/95 backdrop-blur-xl bg-gradient-to-b from-[#10172B]/95 via-[#080C18]/98 to-[#04060E]/95 p-6 flex flex-col justify-between transition-colors overflow-hidden"
                  >
                    {/* Ambient hover glows */}
                    <div className="absolute -top-12 -left-12 w-36 h-36 bg-purple-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/25 transition-all duration-500" />
                    <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-cyan-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/25 transition-all duration-500" />

                    <ChamferCornerBrackets />
                    {adminOverlay}

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1138]/80 border border-purple-500/50 text-purple-200 text-xs font-medium shadow-[0_0_10px_rgba(168,85,247,0.25)]">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              act.type === 'SURVEY'
                                ? 'bg-indigo-400 shadow-[0_0_8px_#818cf8]'
                                : 'bg-purple-400 shadow-[0_0_8px_#c084fc]'
                            }`}
                          />
                          <span>{act.type === 'SURVEY' ? 'Survey' : 'Lesson'}</span>
                        </span>
                        {act.completed && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#06291C]/80 border border-emerald-500/50 text-emerald-300 text-[11px] font-medium shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                            Completed ✓
                          </span>
                        )}
                      </div>
                      <h3 className="text-[18px] font-semibold text-slate-100 group-hover:text-purple-200 transition-colors leading-snug line-clamp-2 mt-2 tracking-tight">
                        {act.title}
                      </h3>
                    </div>

                    {/* Bottom Row with Duration and Bottom-Right Automatic Completion Tick */}
                    <div className="pt-4 flex items-center justify-between mt-auto">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-300/90 font-mono">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{act.duration || '10 min'}</span>
                      </span>

                      {act.completed ? (
                        <div
                          className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 flex items-center justify-center shadow-[0_0_14px_rgba(16,185,129,0.6)] transition-transform transform hover:scale-110"
                          title="Lesson Completed ✓"
                        >
                          <Check className="w-5 h-5 stroke-[3]" />
                        </div>
                      ) : (
                        <span className="w-9 h-9 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300 group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-cyan-600 group-hover:text-white group-hover:border-transparent group-hover:shadow-[0_0_14px_rgba(168,85,247,0.7)] flex items-center justify-center transition-all">
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Dashed "+ Add Activity" Card for Admin */}
            {showAdminControls && (
              <button
                type="button"
                onClick={() => handleOpenAddActivity('LESSON')}
                style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                className="min-h-[200px] p-[1.5px] bg-gradient-to-br from-purple-500/40 via-purple-500/10 to-cyan-500/40 hover:from-purple-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer group filter drop-shadow-[0_2px_10px_rgba(168,85,247,0.2)]"
              >
                <div
                  style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                  className="w-full h-full bg-[#080C18]/80 hover:bg-[#0E1528]/90 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center space-y-2.5 transition-all border border-dashed border-purple-500/40 group-hover:border-purple-400"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300 group-hover:bg-purple-600 group-hover:text-white group-hover:shadow-[0_0_14px_rgba(168,85,247,0.6)] flex items-center justify-center transition-all">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="font-semibold text-sm text-purple-200 group-hover:text-white">Add Activity</div>
                  <p className="text-xs text-slate-400 max-w-[200px]">Add a Lesson, Required Quiz, Completion Badge, or Survey</p>
                </div>
              </button>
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
                              type="url"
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

                          {/* Upload Local Video Button */}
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
                        </div>

                        {/* Progress Bar when uploading */}
                        {uploadingVideo && (
                          <div className="space-y-1 pt-1">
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
                          cues={(activityForm.transcripts || []).map((t) => ({
                            start: Number(t.seconds || 0),
                            text: String(t.text || ''),
                          }))}
                          onChange={(cues) => {
                            const legacy = cues.map((c) => ({
                              time: formatCueTime(c.start),
                              seconds: c.start,
                              text: c.text,
                            }));
                            setActivityForm((prev) => ({
                              ...prev,
                              transcripts: legacy,
                              transcriptsRawText: legacy.map((l) => `${l.time} ${l.text}`).join('\n'),
                            }));
                          }}
                          onNotify={(msg, type) => showToast(msg, type === 'error' ? 'error' : 'success')}
                        />
                      </div>

                      {/* Dedicated Voice Transcript & Timeline Editor */}
                      <div className="pt-3 border-t border-blue-200/60 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <label className="font-semibold text-slate-800 text-xs sm:text-sm flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-indigo-600" />
                            <span>Voice Transcript & Timeline</span>
                            {activityForm.transcripts.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-semibold">
                                {activityForm.transcripts.length} cues
                              </span>
                            )}
                          </label>

                          <div className="flex items-center gap-2">
                            {/* Hidden SRT/VTT file input */}
                            <input
                              ref={srtFileInputRef}
                              type="file"
                              accept=".vtt,.srt,.txt"
                              className="hidden"
                              onChange={handleSrtFileUpload}
                            />
                            <button
                              type="button"
                              onClick={() => srtFileInputRef.current?.click()}
                              className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 hover:underline cursor-pointer"
                            >
                              <FileUp className="w-3 h-3" /> Upload .SRT / .VTT
                            </button>

                            <button
                              type="button"
                              onClick={handleAutoGenerateTimeline}
                              className="text-[11px] text-purple-600 hover:text-purple-800 font-medium flex items-center gap-1 hover:underline cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" /> Auto-Generate Timeline
                            </button>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500">
                          Add spoken voice transcripts with timestamps (e.g. <code className="bg-white px-1 py-0.5 rounded border text-slate-700">00:00 Introduction to lesson</code>). These appear synchronized on the right side of the video player with click-to-seek timeline!
                        </p>

                        <textarea
                          rows={4}
                          value={activityForm.transcriptsRawText}
                          onChange={(e) => handleTranscriptsTextChange(e.target.value)}
                          placeholder={`00:00 Welcome to this lesson\n00:15 Overview of core concepts\n01:30 Step-by-step implementation\n03:45 Summary and next steps`}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />

                        {/* Live Preview of parsed transcript segments */}
                        {activityForm.transcripts.length > 0 && (
                          <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-white border border-slate-200 space-y-1">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Timeline Preview ({activityForm.transcripts.length} segments):
                            </div>
                            {activityForm.transcripts.slice(0, 4).map((cue, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                                <span className="px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 font-mono text-[10px] font-bold shrink-0">
                                  {cue.time}
                                </span>
                                <span className="truncate">{cue.text}</span>
                              </div>
                            ))}
                            {activityForm.transcripts.length > 4 && (
                              <div className="text-[10px] text-slate-400 italic">
                                + {activityForm.transcripts.length - 4} more timeline cues
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activityForm.lessonFormat === 'pdf' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">PDF Document URL</label>
                        <button
                          type="button"
                          disabled={uploadingPdf}
                          onClick={() => pdfFileInputRef.current?.click()}
                          className="text-xs text-[#004A77] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                        >
                          {uploadingPdf ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                          {uploadingPdf ? 'Uploading...' : 'Upload PDF from Device'}
                        </button>
                      </div>
                      <input
                        ref={pdfFileInputRef}
                        type="file"
                        accept=".pdf,application/pdf"
                        className="hidden"
                        onChange={handlePdfFileUpload}
                      />
                      <input
                        type="url"
                        value={activityForm.documentUrl}
                        onChange={(e) => setActivityForm({ ...activityForm, documentUrl: e.target.value })}
                        placeholder="https://res.cloudinary.com/.../slides.pdf"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white"
                      />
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
