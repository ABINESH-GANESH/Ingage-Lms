import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  MessageSquare,
  MessageSquareHeart,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  ActivityType,
  assignCourseToPath,
  createStudioActivity,
  createStudioCourse,
  createStudioPath,
  deleteStudioActivity,
  deleteStudioCourse,
  deleteStudioPath,
  getCourseSurveys,
  getStudioCourseActivities,
  getStudioCourses,
  getStudioPaths,
  LessonFormat,
  removeCourseFromPath,
  reorderPathCourses,
  reorderStudioActivities,
  StudioActivityDTO,
  StudioQuizQuestionPayload,
  toggleActivityPublish,
  toggleCoursePublish,
  togglePathPublish,
  updateStudioActivity,
  updateStudioCourse,
  updateStudioPath,
} from '../../api/learningWorkflowApi';
import { uploadMediaFile } from '../../api/adminApi';
import { generateQuizFromContent } from '../../api/aiApi';
import { AdminTranscriptEditor } from '../../components/learning/AdminTranscriptEditor';
import {
  generateVideoTranscript,
  normalizeCuesClient,
} from '../../api/videoTranscriptApi';
import { FourPetalGlyph, GoogleSkillsFloralBadge } from '../../pages/LearningPathPage';

interface LearningPathStudioPageProps {
  mode?: 'admin' | 'instructor';
  onNavigate?: (path: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DEFAULT_ACTIVITY_FORM = (type: ActivityType): Partial<StudioActivityDTO> => ({
  type,
  lessonFormat: type === 'LESSON' ? 'video' : undefined,
  title:
    type === 'CHECK'
      ? 'Knowledge Check Quiz'
      : type === 'COMPLETION'
        ? 'Course Completion & Badge Claim'
        : type === 'SURVEY'
          ? 'Course Feedback Survey'
          : '',
  description: '',
  duration:
    type === 'CHECK'
      ? '10 min'
      : type === 'SURVEY'
        ? '3 min'
        : type === 'COMPLETION'
          ? '2 min'
          : '15 min',
  durationSeconds: type === 'CHECK' ? 600 : type === 'SURVEY' ? 180 : 900,
  points: type === 'COMPLETION' ? 100 : type === 'CHECK' ? 50 : type === 'SURVEY' ? 15 : 25,
  isRequired: type === 'CHECK' || type === 'LESSON',
  isFreePreview: false,
  published: true,
  videoType: 'youtube',
  videoUrl: '',
  documentUrl: '',
  documentContent: '',
  transcript: [],
  passPercentage: 70,
  quizQuestions:
    type === 'CHECK'
      ? [
        {
          question: 'Sample question: Which architectural standard ensures reliable learning delivery?',
          options: [
            'Learning Path → Course → Activities model with verified progress',
            'Ad-hoc unversioned script deployments without testing',
            'Hardcoded credentials committed directly to repositories',
            'Skipping mandatory prerequisites and bypassing checks',
          ],
          correctAnswer: 0,
          explanation: 'Structured 3-tier architecture ensures consistent student progression.',
        },
      ]
      : [],
  badgeTitle: '',
  badgeDescription: '',
  surveyQuestions: [
    { id: 'sq-1', prompt: 'How would you rate this course overall?', type: 'rating' },
    { id: 'sq-2', prompt: 'How clear and practical were the lessons and knowledge checks?', type: 'choice' },
    { id: 'sq-3', prompt: 'Share any suggestions for future improvements:', type: 'text' },
  ],
});

export const LearningPathStudioPage: React.FC<LearningPathStudioPageProps> = ({
  mode = 'admin',
  onNavigate,
  onShowToast,
}) => {
  const [activeStudioTab, setActiveStudioTab] = useState<'paths' | 'courses' | 'surveys'>('paths');

  // Courses & Activities State
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedCourseMeta, setSelectedCourseMeta] = useState<any>(null);
  const [activities, setActivities] = useState<StudioActivityDTO[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);

  // Manual Lesson Cards Arrangement States (Admin Portal)
  const [draggedActivityIdx, setDraggedActivityIdx] = useState<number | null>(null);
  const [dragOverActivityIdx, setDragOverActivityIdx] = useState<number | null>(null);
  const [visualArrangerOpen, setVisualArrangerOpen] = useState(false);

  // Activity Modal Editor State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Partial<StudioActivityDTO>>(DEFAULT_ACTIVITY_FORM('LESSON'));
  const [savingActivity, setSavingActivity] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState<'video' | 'document' | 'badge' | null>(null);
  const [generatingQuizAi, setGeneratingQuizAi] = useState(false);

  // Learning Paths Management State (Admin)
  const [paths, setPaths] = useState<any[]>([]);
  const [selectedPathId, setSelectedPathId] = useState<string>('');
  const [assignCourseCandidateId, setAssignCourseCandidateId] = useState<string>('');
  const [loadingPaths, setLoadingPaths] = useState(false);

  // Path Creation/Edit Modal
  const [pathModalOpen, setPathModalOpen] = useState(false);
  const [editingPathId, setEditingPathId] = useState<string | null>(null);
  const [pathForm, setPathForm] = useState({
    title: '',
    description: '',
    coverImage: '',
    managedBy: 'Google Cloud',
    level: 'Intermediate',
    category: 'Engineering',
    duration: '6 Months',
    price: 0,
    published: false,
    objectives: ['Master foundational concepts', 'Complete hands-on activities', 'Earn completion credentials'],
    newObjectiveText: '',
  });
  const [savingPath, setSavingPath] = useState(false);
  const [uploadingPathImage, setUploadingPathImage] = useState(false);

  // Course Creation/Edit Modal
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    thumbnail: '',
    duration: '30 minutes',
    level: 'Introductory',
    points: 50,
    category: 'Engineering',
    instructorName: 'INGAGE EDUTECH Faculty',
    isFree: true,
    price: 0,
    published: false,
    pathId: '',
    objectives: ['Understand core concepts', 'Validate readiness via Knowledge Check'],
    newObjectiveText: '',
  });
  const [savingCourse, setSavingCourse] = useState(false);
  const [uploadingCourseThumb, setUploadingCourseThumb] = useState(false);

  // Surveys State
  const [surveyData, setSurveyData] = useState<{
    totalResponses: number;
    averageRating: number;
    responses: any[];
  }>({ totalResponses: 0, averageRating: 0, responses: [] });
  const [loadingSurveys, setLoadingSurveys] = useState(false);

  // Live Student Preview Modal State
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewType, setPreviewType] = useState<'PATH' | 'COURSE' | 'LESSON' | 'CHECK' | 'COMPLETION' | 'SURVEY'>('PATH');
  const [previewTargetData, setPreviewTargetData] = useState<any>(null);

  const notify = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    if (onShowToast) onShowToast(msg, type);
  };

  const loadCoursesAndPaths = useCallback(async () => {
    try {
      setLoadingCourses(true);
      const urlCourseId =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('courseId')
          : null;

      const courseList = await getStudioCourses();
      setCourses(courseList);
      if (urlCourseId && courseList.some((c: any) => c.id === urlCourseId)) {
        setSelectedCourseId(urlCourseId);
      } else if (courseList.length > 0 && !selectedCourseId) {
        setSelectedCourseId(courseList[0].id);
      }

      setLoadingPaths(true);
      const pathList = await getStudioPaths();
      setPaths(pathList);
      if (pathList.length > 0 && !selectedPathId) {
        setSelectedPathId(pathList[0].id);
      }
      setLoadingPaths(false);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to load studio courses and paths.', 'error');
    } finally {
      setLoadingCourses(false);
      setLoadingPaths(false);
    }
  }, [selectedCourseId, selectedPathId]);

  useEffect(() => {
    loadCoursesAndPaths();
  }, [loadCoursesAndPaths]);

  const loadActivitiesForCourse = useCallback(async (cId: string) => {
    if (!cId) return;
    try {
      setLoadingActivities(true);
      const data = await getStudioCourseActivities(cId);
      setSelectedCourseMeta(data.course);
      setActivities(data.activities);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to load course activities.', 'error');
    } finally {
      setLoadingActivities(false);
    }
  }, []);

  const loadSurveysForCourse = useCallback(async (cId: string) => {
    if (!cId) return;
    try {
      setLoadingSurveys(true);
      const res = await getCourseSurveys(cId);
      setSurveyData({
        totalResponses: res.totalResponses || 0,
        averageRating: res.averageRating || 0,
        responses: res.responses || [],
      });
    } catch {
      setSurveyData({ totalResponses: 0, averageRating: 0, responses: [] });
    } finally {
      setLoadingSurveys(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadActivitiesForCourse(selectedCourseId);
      if (activeStudioTab === 'surveys') {
        loadSurveysForCourse(selectedCourseId);
      }
    }
  }, [selectedCourseId, activeStudioTab, loadActivitiesForCourse, loadSurveysForCourse]);

  // ==========================================
  // LEARNING PATH CRUD & PUBLISH WORKFLOW
  // ==========================================
  const openCreatePathModal = () => {
    setEditingPathId(null);
    setPathForm({
      title: '',
      description: '',
      coverImage: '',
      managedBy: 'Google Cloud',
      level: 'Intermediate',
      category: 'Engineering',
      duration: '6 Months',
      price: 0,
      published: false,
      objectives: ['Master foundational concepts', 'Complete hands-on activities', 'Earn completion credentials'],
      newObjectiveText: '',
    });
    setPathModalOpen(true);
  };

  const openEditPathModal = (p: any) => {
    setEditingPathId(p.id);
    setPathForm({
      title: p.title || '',
      description: p.description || p.overview || '',
      coverImage: p.coverImage || p.imageUrl || '',
      managedBy: p.managedBy || 'INGAGE EDUTECH',
      level: p.level || 'Intermediate',
      category: p.category || 'Engineering',
      duration: p.duration || '6 Months',
      price: Number(p.price || 0),
      published: Boolean(p.published),
      objectives: Array.isArray(p.objectives) && p.objectives.length > 0 ? [...p.objectives] : ['Core Engineering'],
      newObjectiveText: '',
    });
    setPathModalOpen(true);
  };

  const handleUploadPathCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingPathImage(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setPathForm((prev) => ({ ...prev, coverImage: res.url }));
      notify('Cover image uploaded to Cloudinary.', 'success');
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingPathImage(false);
    }
  };

  const handleSavePath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pathForm.title.trim()) {
      notify('Learning Path title is required.', 'error');
      return;
    }
    try {
      setSavingPath(true);
      if (editingPathId) {
        await updateStudioPath(editingPathId, {
          title: pathForm.title.trim(),
          description: pathForm.description.trim(),
          coverImage: pathForm.coverImage,
          managedBy: pathForm.managedBy.trim(),
          level: pathForm.level,
          category: pathForm.category,
          duration: pathForm.duration,
          price: pathForm.price,
          published: pathForm.published,
          objectives: pathForm.objectives,
        });
        notify('Learning Path updated successfully.', 'success');
      } else {
        await createStudioPath({
          title: pathForm.title.trim(),
          description: pathForm.description.trim(),
          coverImage: pathForm.coverImage,
          managedBy: pathForm.managedBy.trim(),
          level: pathForm.level,
          category: pathForm.category,
          duration: pathForm.duration,
          price: pathForm.price,
          published: pathForm.published,
          objectives: pathForm.objectives,
        });
        notify('Learning Path created successfully.', 'success');
      }
      setPathModalOpen(false);
      const refreshed = await getStudioPaths();
      setPaths(refreshed);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to save Learning Path.', 'error');
    } finally {
      setSavingPath(false);
    }
  };

  const handleDeletePath = async (p: any) => {
    const msg = `Are you sure you want to permanently delete Learning Path "${p.title}"? Assigned courses will be unlinked without losing course or student data.`;
    if (!window.confirm(msg)) return;
    try {
      await deleteStudioPath(p.id);
      notify('Learning Path deleted.', 'success');
      const refreshed = await getStudioPaths();
      setPaths(refreshed);
      if (selectedPathId === p.id) {
        setSelectedPathId(refreshed[0]?.id || '');
      }
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to delete Learning Path.', 'error');
    }
  };

  const handleTogglePathPublish = async (p: any) => {
    const willPublish = p.published === false;
    try {
      const res = await togglePathPublish(p.id, willPublish);
      notify(res.message || (willPublish ? 'Published to Student Portal!' : 'Saved as Draft.'), 'success');
      const refreshed = await getStudioPaths();
      setPaths(refreshed);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Validation failed for publishing Learning Path.';
      notify(msg, 'error');
    }
  };

  const selectedPathObj = paths.find((p) => p.id === selectedPathId) || null;

  const handleAssignCourseToPath = async () => {
    if (!selectedPathId || !assignCourseCandidateId) return;
    try {
      await assignCourseToPath(selectedPathId, assignCourseCandidateId);
      notify('Course assigned to Learning Path.', 'success');
      setAssignCourseCandidateId('');
      const updated = await getStudioPaths();
      setPaths(updated);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to assign course.', 'error');
    }
  };

  const handleRemoveCourseFromPath = async (courseId: string) => {
    if (!selectedPathId) return;
    try {
      await removeCourseFromPath(selectedPathId, courseId);
      notify('Course removed from Learning Path.', 'success');
      const updated = await getStudioPaths();
      setPaths(updated);
    } catch {
      notify('Failed to remove course.', 'error');
    }
  };

  const handleReorderPathCourse = async (idx: number, dir: -1 | 1) => {
    if (!selectedPathObj) return;
    const list = [...(selectedPathObj.courses || [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    try {
      await reorderPathCourses(
        selectedPathObj.id,
        list.map((c: any) => c.id)
      );
      const updated = await getStudioPaths();
      setPaths(updated);
      notify('Course order updated in Learning Path.', 'success');
    } catch {
      notify('Failed to reorder path courses.', 'error');
    }
  };

  // ==========================================
  // COURSE CRUD & PUBLISH WORKFLOW
  // ==========================================
  const openCreateCourseModal = (prefillPathId?: string) => {
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      description: '',
      thumbnail: '',
      duration: '30 minutes',
      level: 'Introductory',
      points: 50,
      category: 'Engineering',
      instructorName: 'INGAGE EDUTECH Faculty',
      isFree: true,
      price: 0,
      published: false,
      pathId: prefillPathId || selectedPathId || '',
      objectives: ['Understand core principles', 'Complete interactive activities'],
      newObjectiveText: '',
    });
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (c: any) => {
    setEditingCourseId(c.id);
    setCourseForm({
      title: c.title || '',
      description: c.description || '',
      thumbnail: c.thumbnail || c.imageUrl || '',
      duration: c.duration || '30 minutes',
      level: c.level || 'Introductory',
      points: Number(c.points || 50),
      category: c.category || 'Engineering',
      instructorName: c.instructorName || 'INGAGE EDUTECH Faculty',
      isFree: Boolean(c.isFree),
      price: Number(c.price || 0),
      published: Boolean(c.published),
      pathId: selectedPathId || '',
      objectives: Array.isArray(c.objectives) && c.objectives.length > 0 ? [...c.objectives] : ['Core Learning Module'],
      newObjectiveText: '',
    });
    setCourseModalOpen(true);
  };

  const handleUploadCourseThumb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCourseThumb(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setCourseForm((prev) => ({ ...prev, thumbnail: res.url }));
      notify('Course thumbnail uploaded to Cloudinary.', 'success');
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Thumbnail upload failed.', 'error');
    } finally {
      setUploadingCourseThumb(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title.trim()) {
      notify('Course title is required.', 'error');
      return;
    }
    try {
      setSavingCourse(true);
      if (editingCourseId) {
        await updateStudioCourse(editingCourseId, {
          title: courseForm.title.trim(),
          description: courseForm.description.trim(),
          thumbnail: courseForm.thumbnail,
          duration: courseForm.duration,
          level: courseForm.level,
          points: courseForm.points,
          category: courseForm.category,
          instructorName: courseForm.instructorName,
          isFree: courseForm.isFree,
          price: courseForm.price,
          published: courseForm.published,
          objectives: courseForm.objectives,
        });
        notify('Course updated successfully.', 'success');
      } else {
        const res = await createStudioCourse({
          title: courseForm.title.trim(),
          description: courseForm.description.trim(),
          thumbnail: courseForm.thumbnail,
          duration: courseForm.duration,
          level: courseForm.level,
          points: courseForm.points,
          category: courseForm.category,
          instructorName: courseForm.instructorName,
          isFree: courseForm.isFree,
          price: courseForm.price,
          published: courseForm.published,
          objectives: courseForm.objectives,
          pathId: courseForm.pathId || undefined,
        });
        notify('Course created with seeded Lesson & Badge activities.', 'success');
        if (res.course?.id) {
          setSelectedCourseId(res.course.id);
        }
      }
      setCourseModalOpen(false);
      const refreshedCourses = await getStudioCourses();
      setCourses(refreshedCourses);
      const refreshedPaths = await getStudioPaths();
      setPaths(refreshedPaths);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to save course.', 'error');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!window.confirm('Delete this course permanently? All activities in this course will also be deleted.')) {
      return;
    }
    try {
      await deleteStudioCourse(courseId);
      notify('Course deleted successfully.', 'success');
      const refreshed = await getStudioCourses();
      setCourses(refreshed);
      if (selectedCourseId === courseId) {
        setSelectedCourseId(refreshed[0]?.id || '');
      }
      const refreshedPaths = await getStudioPaths();
      setPaths(refreshedPaths);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to delete course.', 'error');
    }
  };

  const handleToggleCoursePublish = async (c: any) => {
    const willPublish = c.published === false;
    try {
      const res = await toggleCoursePublish(c.id, willPublish);
      notify(res.message || (willPublish ? 'Course published!' : 'Course saved as draft.'), 'success');
      const refreshed = await getStudioCourses();
      setCourses(refreshed);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Cannot publish course without activities.', 'error');
    }
  };

  // ==========================================
  // ACTIVITY BUILDER HANDLERS
  // ==========================================
  const openCreateModal = (type: ActivityType) => {
    setEditingActivityId(null);
    setFormState(DEFAULT_ACTIVITY_FORM(type));
    setEditorOpen(true);
  };

  const openEditModal = (act: StudioActivityDTO) => {
    setEditingActivityId(act.id);
    setFormState({
      ...act,
      transcript: normalizeCuesClient(act.transcript || act.transcripts || []),
      quizQuestions: act.quizQuestions ? act.quizQuestions.map((q) => ({ ...q, options: [...q.options] })) : [],
    });
    setEditorOpen(true);
  };

  const handleUploadMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: 'video' | 'document' | 'badge'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingMedia(category);
      const res = await uploadMediaFile(
        file,
        category === 'video' ? 'video' : category === 'document' ? 'document' : 'thumbnail'
      );
      if (category === 'video') {
        setFormState((prev) => ({ ...prev, videoType: 'upload', videoUrl: res.url }));
        if (!Array.isArray(formState.transcript) || formState.transcript.length === 0) {
          setFormState((prev) => ({ ...prev, transcriptStatus: 'processing', transcriptError: '' }));
          void generateVideoTranscript(editingActivityId, {
            videoUrl: res.url,
            videoType: 'upload',
          })
            .then((gen) => {
              setFormState((prev) => ({
                ...prev,
                transcript: gen.transcript,
                transcriptStatus: 'completed',
                transcriptError: '',
              }));
              notify(`Auto-generated ${gen.transcript.length} transcript segments!`, 'success');
            })
            .catch((genErr: any) => {
              const msg = genErr?.response?.data?.message || genErr?.message || 'Auto-transcription skipped.';
              setFormState((prev) => ({
                ...prev,
                transcriptStatus: 'failed',
                transcriptError: msg,
              }));
            });
        }
      } else if (category === 'document') {
        setFormState((prev) => ({ ...prev, documentUrl: res.url, lessonFormat: 'pdf' }));
      } else {
        setFormState((prev) => ({ ...prev, badgeImageUrl: res.url }));
      }
      notify(`${category === 'video' ? 'Video' : category === 'document' ? 'PDF Document' : 'Badge image'} uploaded to Cloudinary.`, 'success');
    } catch (err: any) {
      notify(err?.response?.data?.message || 'File upload failed.', 'error');
    } finally {
      setUploadingMedia(null);
    }
  };

  const handleGenerateAiQuiz = async () => {
    const contextText =
      selectedCourseMeta?.description ||
      formState.description ||
      formState.title ||
      selectedCourseMeta?.title ||
      'Software engineering concepts';
    try {
      setGeneratingQuizAi(true);
      const generated = await generateQuizFromContent(contextText, 5, {
        courseTitle: selectedCourseMeta?.title,
        moduleTitle: formState.title,
      });
      if (Array.isArray(generated) && generated.length > 0) {
        const mapped: StudioQuizQuestionPayload[] = generated.map((g: any) => ({
          question: g.question || g.questionText || 'Question',
          options: Array.isArray(g.options) ? g.options.map(String) : ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: Number(g.correctAnswer ?? g.correctOptionIndex ?? 0),
          explanation: g.explanation || '',
        }));
        setFormState((prev) => ({ ...prev, quizQuestions: mapped }));
        notify(`Generated ${mapped.length} quiz questions with AI.`, 'success');
      } else {
        notify('AI could not generate questions right now.', 'error');
      }
    } catch {
      notify('AI quiz generation failed.', 'error');
    } finally {
      setGeneratingQuizAi(false);
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !formState.title?.trim() || !formState.type) {
      notify('Activity title is required.', 'error');
      return;
    }

    try {
      setSavingActivity(true);
      if (editingActivityId) {
        await updateStudioActivity(editingActivityId, formState);
        notify('Activity updated.', 'success');
      } else {
        await createStudioActivity(selectedCourseId, {
          ...formState,
          type: formState.type,
          title: formState.title.trim(),
        });
        notify('Activity created.', 'success');
      }
      setEditorOpen(false);
      await loadActivitiesForCourse(selectedCourseId);
      const refreshedCourses = await getStudioCourses();
      setCourses(refreshedCourses);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to save activity.', 'error');
    } finally {
      setSavingActivity(false);
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!window.confirm('Delete this activity permanently? Student progress for it will be removed.')) {
      return;
    }
    try {
      await deleteStudioActivity(activityId);
      notify('Activity deleted.', 'success');
      await loadActivitiesForCourse(selectedCourseId);
    } catch (err: any) {
      notify(err?.response?.data?.message || 'Failed to delete activity.', 'error');
    }
  };

  const handleTogglePublish = async (act: StudioActivityDTO) => {
    try {
      await toggleActivityPublish(act.id, act.published === false);
      notify(act.published === false ? 'Activity published.' : 'Activity hidden.', 'success');
      await loadActivitiesForCourse(selectedCourseId);
    } catch {
      notify('Failed to update publish status.', 'error');
    }
  };

  const handleMoveActivity = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activities.length) return;
    const reordered = [...activities];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    setActivities(reordered);
    try {
      await reorderStudioActivities(
        selectedCourseId,
        reordered.map((a) => a.id)
      );
      notify('Activity order updated and saved in Firestore.', 'success');
    } catch {
      notify('Failed to save activity order.', 'error');
      await loadActivitiesForCourse(selectedCourseId);
    }
  };

  const handleMoveActivityToPosition = async (fromIdx: number, targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= activities.length || fromIdx === targetIdx) return;
    const reordered = [...activities];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(targetIdx, 0, moved);
    setActivities(reordered);
    try {
      await reorderStudioActivities(
        selectedCourseId,
        reordered.map((a) => a.id)
      );
      notify(`Activity moved to slot #${targetIdx + 1} and saved in Firestore.`, 'success');
    } catch {
      notify('Failed to save activity order.', 'error');
      await loadActivitiesForCourse(selectedCourseId);
    }
  };

  const handleDropActivity = async (targetIdx: number) => {
    if (draggedActivityIdx === null || draggedActivityIdx === targetIdx) return;
    await handleMoveActivityToPosition(draggedActivityIdx, targetIdx);
    setDraggedActivityIdx(null);
    setDragOverActivityIdx(null);
  };

  // ==========================================
  // LIVE PREVIEW MODAL LAUNCHER
  // ==========================================
  const openPreview = (type: 'PATH' | 'COURSE' | 'LESSON' | 'CHECK' | 'COMPLETION' | 'SURVEY', itemData?: any) => {
    setPreviewType(type);
    setPreviewTargetData(itemData || null);
    setPreviewModalOpen(true);
  };

  return (
    <div className="space-y-6 text-[#172B4D] pb-16 font-sans">
      {/* ── Studio Header & Unified Navigation ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#DCEEFF] text-[#0B537D] text-xs font-bold uppercase tracking-wider">
              {mode === 'admin' ? 'Admin Management Studio' : 'Instructor Studio'}
            </span>
            <span className="text-xs text-slate-500 font-medium">Firestore Connected</span>
          </div>
          <h1 className="text-2xl font-bold text-[#172B4D] tracking-tight mt-1">
            Learning Path → Course → Activities Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Create, sequence, validate and publish structured learning content for the student portal.
          </p>
        </div>

        {/* 3 Main Studio Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveStudioTab('paths')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeStudioTab === 'paths'
              ? 'bg-[#172B4D] text-white shadow-xs'
              : 'bg-[#F5F7FA] text-slate-700 hover:bg-slate-200/70'
              }`}
          >
            <Layers className="w-4 h-4" />
            <span>Learning Paths ({paths.length})</span>
          </button>

          <button
            onClick={() => setActiveStudioTab('courses')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeStudioTab === 'courses'
              ? 'bg-[#172B4D] text-white shadow-xs'
              : 'bg-[#F5F7FA] text-slate-700 hover:bg-slate-200/70'
              }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Course & Activities ({courses.length})</span>
          </button>

          <button
            onClick={() => setActiveStudioTab('surveys')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${activeStudioTab === 'surveys'
              ? 'bg-[#172B4D] text-white shadow-xs'
              : 'bg-[#F5F7FA] text-slate-700 hover:bg-slate-200/70'
              }`}
          >
            <MessageSquareHeart className="w-4 h-4" />
            <span>Student Surveys</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: LEVEL 1 — LEARNING PATH MANAGEMENT (ADMIN)
      ========================================================================= */}
      {activeStudioTab === 'paths' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[#172B4D]">Learning Paths</span>
              <span className="text-xs text-slate-500 font-medium">
                ({paths.filter((p) => p.published).length} Published, {paths.filter((p) => !p.published).length} Draft)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={loadCoursesAndPaths}
                disabled={loadingPaths}
                className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPaths ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              {mode === 'admin' && (
                <button
                  onClick={openCreatePathModal}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#0B537D] hover:bg-[#084163] text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Learning Path</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Paths List */}
            <div className="lg:col-span-5 space-y-3">
              {loadingPaths ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                  Loading Learning Paths...
                </div>
              ) : paths.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500 space-y-3">
                  <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                  <p>No learning paths found in Firestore.</p>
                  <button
                    onClick={openCreatePathModal}
                    className="px-4 py-2 bg-[#0B537D] text-white rounded-xl text-xs font-semibold"
                  >
                    + Create First Learning Path
                  </button>
                </div>
              ) : (
                paths.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPathId(p.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${selectedPathId === p.id
                      ? 'border-[#0B537D] bg-white ring-2 ring-[#0B537D]/20 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${p.published
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                          >
                            {p.published ? 'Published' : 'Draft'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {p.level} • {p.duration}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm text-[#172B4D] mt-1.5 truncate">
                          {p.title}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                          {p.description || 'No description provided.'}
                        </p>
                        <div className="mt-2 text-[11px] text-[#0B537D] font-semibold">
                          {(p.courses || []).length} Courses • {p.totalActivities || 0} Activities • Managed by {p.managedBy}
                        </div>
                      </div>

                      {/* Path Cover Thumbnail */}
                      {p.coverImage ? (
                        <img
                          src={p.coverImage}
                          alt={p.title}
                          className="w-16 h-12 rounded-lg object-cover shrink-0 border border-slate-200"
                        />
                      ) : (
                        <div className="w-16 h-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Right Detailed Manager for Selected Learning Path */}
            <div className="lg:col-span-7">
              {selectedPathObj ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-xs">
                  {/* Selected Path Header Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${selectedPathObj.published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                            }`}
                        >
                          {selectedPathObj.published ? 'Published' : 'Draft Mode'}
                        </span>
                        <span className="text-xs text-slate-500">
                          Managed by <strong>{selectedPathObj.managedBy}</strong>
                        </span>
                      </div>
                      <h2 className="text-xl font-bold text-[#172B4D]">{selectedPathObj.title}</h2>
                      <p className="text-xs text-slate-600 mt-1 max-w-xl">
                        {selectedPathObj.description || 'Structured learning roadmap'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => openPreview('PATH', selectedPathObj)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#172B4D] hover:bg-[#F5F7FA] cursor-pointer"
                        title="Live Student Preview"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#0B537D]" />
                        <span>Preview</span>
                      </button>

                      {mode === 'admin' && (
                        <>
                          <button
                            onClick={() => openEditPathModal(selectedPathObj)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            onClick={() => handleTogglePathPublish(selectedPathObj)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${selectedPathObj.published
                              ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                          >
                            {selectedPathObj.published ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Save as Draft</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Publish Path</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => handleDeletePath(selectedPathObj)}
                            className="p-1.5 rounded-xl border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete Learning Path"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Assign Existing Course or Create Course inside this Path */}
                  <div className="space-y-3 bg-[#F5F7FA] p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#172B4D]">Add Course to this Path:</span>
                      <button
                        onClick={() => openCreateCourseModal(selectedPathObj.id)}
                        className="text-xs font-bold text-[#0B537D] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Brand New Course</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={assignCourseCandidateId}
                        onChange={(e) => setAssignCourseCandidateId(e.target.value)}
                        className="flex-1 min-w-[220px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-[#172B4D]"
                      >
                        <option value="">Choose existing course to link...</option>
                        {courses
                          .filter(
                            (c) => !(selectedPathObj.courses || []).some((pc: any) => pc.id === c.id)
                          )
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title} ({c.totalActivities || 0} activities)
                            </option>
                          ))}
                      </select>
                      <button
                        onClick={handleAssignCourseToPath}
                        disabled={!assignCourseCandidateId}
                        className="px-4 py-2 rounded-xl bg-[#0B537D] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer hover:bg-[#084163]"
                      >
                        Link Course
                      </button>
                    </div>
                  </div>

                  {/* Course Sequence inside Path */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Course Order (Displayed in Student Path View)
                      </h4>
                      <span className="text-xs text-slate-500">
                        {(selectedPathObj.courses || []).length} Courses Assigned
                      </span>
                    </div>

                    {(selectedPathObj.courses || []).length === 0 ? (
                      <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500 space-y-2">
                        <BookOpen className="w-6 h-6 text-slate-300 mx-auto" />
                        <p>No courses assigned to this Learning Path yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(selectedPathObj.courses || []).map((pc: any, idx: number) => (
                          <div
                            key={pc.id}
                            className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:border-slate-300"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-[#DCEEFF] text-[#0B537D] text-xs font-bold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-xs sm:text-sm text-[#172B4D] truncate">
                                  {pc.title}
                                </div>
                                <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                  <span>{pc.duration}</span>
                                  <span>•</span>
                                  <span>{pc.level}</span>
                                  <span>•</span>
                                  <span>{pc.totalActivities || 0} Activities</span>
                                  {pc.published === false && (
                                    <span className="text-amber-700 font-bold">(Draft)</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleReorderPathCourse(idx, -1)}
                                disabled={idx === 0}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleReorderPathCourse(idx, 1)}
                                disabled={idx === selectedPathObj.courses.length - 1}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedCourseId(pc.id);
                                  setActiveStudioTab('courses');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#DCEEFF] hover:bg-[#CCE5FC] text-[#0B537D] text-xs font-semibold cursor-pointer"
                              >
                                Manage Activities →
                              </button>
                              <button
                                onClick={() => handleRemoveCourseFromPath(pc.id)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Remove Course from Path"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                  Select a Learning Path from the left to configure its details and courses.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: LEVEL 2 & 3 — COURSE & ACTIVITY BUILDER
      ========================================================================= */}
      {activeStudioTab === 'courses' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[#172B4D]">Courses & Activities</span>
              <span className="text-xs text-slate-500 font-medium">({courses.length} Courses available)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={loadCoursesAndPaths}
                disabled={loadingCourses}
                className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCourses ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                onClick={() => openCreateCourseModal()}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#0B537D] hover:bg-[#084163] text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Course</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Course Selector Column */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-500">
                  Select Course to Edit
                </span>
                <span className="text-xs font-bold text-[#0B537D]">{courses.length}</span>
              </div>

              <div className="space-y-1.5 max-h-[68vh] overflow-y-auto pr-1">
                {courses.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCourseId(c.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${selectedCourseId === c.id
                      ? 'bg-[#172B4D] border-[#172B4D] text-white shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-[#F5F7FA] text-[#172B4D]'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs sm:text-sm line-clamp-1">{c.title}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${selectedCourseId === c.id
                          ? 'bg-blue-400/20 text-blue-200'
                          : c.published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                          }`}
                      >
                        {c.published ? 'Live' : 'Draft'}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] mt-1.5 flex items-center justify-between ${selectedCourseId === c.id ? 'text-blue-200' : 'text-slate-500'
                        }`}
                    >
                      <span>
                        {c.totalActivities || 0} activities • {c.points || 0} pts
                      </span>
                      <span>{c.duration}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Activities Workspace */}
            <div className="lg:col-span-8 space-y-5">
              {selectedCourseMeta ? (
                <>
                  {/* Selected Course Header Banner */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${selectedCourseMeta.published !== false
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                              }`}
                          >
                            {selectedCourseMeta.published !== false ? 'Published' : 'Draft'}
                          </span>
                          <span className="text-xs text-slate-500">
                            {selectedCourseMeta.duration} • {selectedCourseMeta.level} • {selectedCourseMeta.points} pts
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-[#172B4D]">
                          {selectedCourseMeta.title}
                        </h2>
                        <p className="text-xs text-slate-600 mt-1">
                          {selectedCourseMeta.description || 'No description provided.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => openPreview('COURSE', selectedCourseMeta)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#172B4D] hover:bg-[#F5F7FA] cursor-pointer"
                          title="Preview student course overview page"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#0B537D]" />
                          <span>Preview Course</span>
                        </button>

                        <button
                          onClick={() => openEditCourseModal(selectedCourseMeta)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit Info</span>
                        </button>

                        <button
                          onClick={() => handleToggleCoursePublish(selectedCourseMeta)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${selectedCourseMeta.published !== false
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-600 text-white'
                            }`}
                        >
                          {selectedCourseMeta.published !== false ? 'Unpublish' : 'Publish Course'}
                        </button>

                        {mode === 'admin' && (
                          <button
                            onClick={() => handleDeleteCourse(selectedCourseMeta.id)}
                            className="p-1.5 rounded-xl border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete Course"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 4 Activity Creation Buttons */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 mr-1 uppercase tracking-wider">
                        Add Activity:
                      </span>
                      <button
                        onClick={() => openCreateModal('LESSON')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Lesson
                      </button>
                      <button
                        onClick={() => openCreateModal('CHECK')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Check (Quiz)
                      </button>
                      <button
                        onClick={() => openCreateModal('COMPLETION')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Completion (Badge Claim)
                      </button>
                      <button
                        onClick={() => openCreateModal('SURVEY')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Survey
                      </button>
                    </div>
                  </div>

                  {/* Activity Sequence (Ordered Cards) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1 flex-wrap gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Activity Sequence ({activities.length})
                        </span>
                        <span className="text-xs text-slate-400 block sm:inline sm:ml-2">
                          • Drag cards or select slots to arrange manually
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setVisualArrangerOpen(true)}
                        disabled={activities.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B537D] hover:bg-[#084163] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-40 transition"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>Manual Cards Arranger</span>
                      </button>
                    </div>

                    {loadingActivities ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                        Loading course activities...
                      </div>
                    ) : activities.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 space-y-2">
                        <ClipboardCheck className="w-7 h-7 text-slate-300 mx-auto" />
                        <p>No activities in this course yet.</p>
                        <p className="text-xs text-slate-400">Use the buttons above to add a Lesson, Check Quiz, Completion Badge, or Survey.</p>
                      </div>
                    ) : (
                      activities.map((act, idx) => (
                        <div
                          key={act.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedActivityIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverActivityIdx !== idx) setDragOverActivityIdx(idx);
                          }}
                          onDragLeave={() => {
                            if (dragOverActivityIdx === idx) setDragOverActivityIdx(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropActivity(idx);
                          }}
                          className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs transition-all ${
                            dragOverActivityIdx === idx
                              ? 'border-2 border-dashed border-[#0B537D] bg-blue-50/50 scale-[1.01]'
                              : act.published === false
                              ? 'border-amber-200 bg-amber-50/20'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {/* Drag Handle */}
                            <div
                              className="p-1 rounded hover:bg-slate-100 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 mt-1 shrink-0"
                              title="Drag to rearrange"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>

                            <div className="w-10 h-10 rounded-xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center shrink-0">
                              {act.type === 'CHECK' ? (
                                <ClipboardCheck className="w-5 h-5 text-purple-600" />
                              ) : act.type === 'COMPLETION' ? (
                                <Award className="w-5 h-5 text-amber-600" />
                              ) : act.type === 'SURVEY' ? (
                                <MessageSquareHeart className="w-5 h-5 text-emerald-600" />
                              ) : act.lessonFormat === 'video' ? (
                                <PlayCircle className="w-5 h-5 text-blue-600" />
                              ) : (
                                <FileText className="w-5 h-5 text-blue-600" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                {/* Position Selector */}
                                <select
                                  value={idx + 1}
                                  onChange={(e) => handleMoveActivityToPosition(idx, Number(e.target.value) - 1)}
                                  className="font-extrabold text-[#0B537D] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded px-1.5 py-0.5 text-xs cursor-pointer focus:outline-none"
                                  title="Change position number directly"
                                >
                                  {activities.map((_, i) => (
                                    <option key={i} value={i + 1}>
                                      Slot #{i + 1}
                                    </option>
                                  ))}
                                </select>
                                <span className="font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#172B4D]">
                                  {act.type}
                                </span>
                                <span className="text-slate-500 font-medium">+{act.points} pts</span>
                                <span className="text-slate-500 font-medium">{act.duration}</span>
                                {act.isRequired && (
                                  <span className="text-blue-700 font-bold">Required</span>
                                )}
                                {act.published === false && (
                                  <span className="text-amber-700 font-bold bg-amber-100/60 px-1.5 py-0.5 rounded">
                                    Draft (Hidden)
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-sm text-[#172B4D] mt-1 truncate">
                                {act.title}
                              </div>
                              {act.type === 'CHECK' && (
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {act.quizQuestions?.length || 0} questions • Passing score: {act.passPercentage || 70}%
                                </div>
                              )}
                              {act.type === 'COMPLETION' && (
                                <div className="text-xs text-amber-700 mt-0.5 font-medium">
                                  Badge: {act.badgeTitle || `${selectedCourseMeta.title} Badge`}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Reordering & Action Controls */}
                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              onClick={() => handleMoveActivity(idx, -1)}
                              disabled={idx === 0}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleMoveActivity(idx, 1)}
                              disabled={idx === activities.length - 1}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => openPreview(act.type, { ...act, course: selectedCourseMeta })}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                              title="Preview this activity"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleTogglePublish(act)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                              title={act.published === false ? 'Publish' : 'Unpublish'}
                            >
                              {act.published === false ? (
                                <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                            </button>
                            <button
                              onClick={() => openEditModal(act)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 text-blue-700 cursor-pointer"
                              title="Edit Activity"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteActivity(act.id)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 text-red-600 cursor-pointer"
                              title="Delete Activity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                  Select a course on the left to manage its activities.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: COURSE SURVEY RESPONSES & ANALYTICS
      ========================================================================= */}
      {activeStudioTab === 'surveys' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#172B4D]">
                Student Survey Feedback & Quality Ratings
              </h2>
              <p className="text-xs text-slate-500">
                Course: <strong>{selectedCourseMeta?.title || 'Select a course'}</strong> • {surveyData.totalResponses} responses • Average Rating: {surveyData.averageRating} / 5
              </p>
            </div>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm bg-[#F5F7FA]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {loadingSurveys ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading student survey feedback...</div>
          ) : surveyData.responses.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No student feedback submissions recorded for this course yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {surveyData.responses.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#172B4D]">
                      {r.userName} ({r.userEmail})
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-2xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating} / 5
                    </span>
                  </div>
                  {r.helpfulAspects && (
                    <div className="text-xs text-slate-600 font-medium">Clarity Rating: {r.helpfulAspects}</div>
                  )}
                  {r.comment && (
                    <p className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200">
                      "{r.comment}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODAL 1: CREATE / EDIT LEARNING PATH (ADMIN)
      ========================================================================= */}
      {pathModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#172B4D]">
                {editingPathId ? 'Edit Learning Path' : 'Create New Learning Path'}
              </h3>
              <button
                onClick={() => setPathModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePath} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Learning Path Title *</label>
                <input
                  type="text"
                  required
                  value={pathForm.title}
                  onChange={(e) => setPathForm({ ...pathForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  placeholder="e.g. Advanced: Generative AI for Developers"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={pathForm.description}
                  onChange={(e) => setPathForm({ ...pathForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                  placeholder="Full path overview for students"
                />
              </div>

              {/* Cover Image Upload (Cloudinary) */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Cover Image</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pathForm.coverImage}
                    onChange={(e) => setPathForm({ ...pathForm, coverImage: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="https://... or upload below"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPathImage ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleUploadPathCover}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Managed By</label>
                  <input
                    type="text"
                    value={pathForm.managedBy}
                    onChange={(e) => setPathForm({ ...pathForm, managedBy: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. Google Cloud or INGAGE"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty Level</label>
                  <select
                    value={pathForm.level}
                    onChange={(e) => setPathForm({ ...pathForm, level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="Introductory">Introductory</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Duration</label>
                  <input
                    type="text"
                    value={pathForm.duration}
                    onChange={(e) => setPathForm({ ...pathForm, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="e.g. 6 Months"
                  />
                </div>
              </div>

              {/* Objectives List */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-600">Learning Objectives</label>
                <div className="space-y-1.5">
                  {pathForm.objectives.map((obj, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0B537D] shrink-0" />
                      <input
                        type="text"
                        value={obj}
                        onChange={(e) => {
                          const next = [...pathForm.objectives];
                          next[oIdx] = e.target.value;
                          setPathForm({ ...pathForm, objectives: next });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = pathForm.objectives.filter((_, i) => i !== oIdx);
                          setPathForm({ ...pathForm, objectives: next });
                        }}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={pathForm.newObjectiveText}
                      onChange={(e) => setPathForm({ ...pathForm, newObjectiveText: e.target.value })}
                      placeholder="Add new learning objective..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (pathForm.newObjectiveText.trim()) {
                          setPathForm({
                            ...pathForm,
                            objectives: [...pathForm.objectives, pathForm.newObjectiveText.trim()],
                            newObjectiveText: '',
                          });
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#172B4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pathForm.published}
                    onChange={(e) => setPathForm({ ...pathForm, published: e.target.checked })}
                    className="w-4 h-4 accent-[#0B537D]"
                  />
                  <span>Publish immediately to Student Portal (Uncheck to save as Draft)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setPathModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPath}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B537D] text-white text-xs sm:text-sm font-semibold hover:bg-[#084163] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {savingPath ? 'Saving...' : editingPathId ? 'Save Changes' : 'Create Learning Path'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: CREATE / EDIT COURSE
      ========================================================================= */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#172B4D]">
                {editingCourseId ? 'Edit Course' : 'Create New Course'}
              </h3>
              <button
                onClick={() => setCourseModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  placeholder="e.g. Introduction to Image Generation"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                  placeholder="Explain what students will learn in this course"
                />
              </div>

              {/* Thumbnail Upload (Cloudinary) */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Course Thumbnail Image</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={courseForm.thumbnail}
                    onChange={(e) => setCourseForm({ ...courseForm, thumbnail: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="https://... or upload"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCourseThumb ? 'Uploading...' : 'Upload Thumbnail'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleUploadCourseThumb}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Duration</label>
                  <input
                    type="text"
                    value={courseForm.duration}
                    onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="30 minutes"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty Level</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="Introductory">Introductory</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Points</label>
                  <input
                    type="number"
                    min={0}
                    value={courseForm.points}
                    onChange={(e) => setCourseForm({ ...courseForm, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Instructor</label>
                  <input
                    type="text"
                    value={courseForm.instructorName}
                    onChange={(e) => setCourseForm({ ...courseForm, instructorName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    placeholder="Faculty Name"
                  />
                </div>
              </div>

              {/* Assign to Learning Path */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Assign to Learning Path (Optional)
                </label>
                <select
                  value={courseForm.pathId}
                  onChange={(e) => setCourseForm({ ...courseForm, pathId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                >
                  <option value="">Standalone Course (None)</option>
                  {paths.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#172B4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={courseForm.published}
                    onChange={(e) => setCourseForm({ ...courseForm, published: e.target.checked })}
                    className="w-4 h-4 accent-[#0B537D]"
                  />
                  <span>Publish course (Uncheck to keep as Draft)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B537D] text-white text-xs sm:text-sm font-semibold hover:bg-[#084163] disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {savingCourse ? 'Saving...' : editingCourseId ? 'Save Changes' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: ACTIVITY BUILDER (LESSON | CHECK | COMPLETION | SURVEY)
      ========================================================================= */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-[#172B4D]">
                {editingActivityId ? `Edit ${formState.type} Activity` : `New ${formState.type} Activity`}
              </h3>
              <button
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveActivity} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Activity Title *</label>
                <input
                  type="text"
                  required
                  value={formState.title || ''}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
                  placeholder="Enter activity title"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formState.description || ''}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300"
                  placeholder="Brief overview for students"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Duration Label</label>
                  <input
                    type="text"
                    value={formState.duration || ''}
                    onChange={(e) => setFormState({ ...formState, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    placeholder="15 min"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Points</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.points ?? 25}
                    onChange={(e) => setFormState({ ...formState, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="flex items-end gap-4 pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.isFreePreview)}
                      onChange={(e) =>
                        setFormState({ ...formState, isFreePreview: e.target.checked })
                      }
                    />
                    Free Preview
                  </label>
                  {formState.type === 'LESSON' && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.isRequired !== false}
                        onChange={(e) =>
                          setFormState({ ...formState, isRequired: e.target.checked })
                        }
                      />
                      Required
                    </label>
                  )}
                </div>
              </div>

              {/* ── TYPE A: LESSON SPECIFIC FIELDS ── */}
              {formState.type === 'LESSON' && (
                <div className="space-y-3 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Lesson Format
                      </label>
                      <select
                        value={formState.lessonFormat || 'video'}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            lessonFormat: e.target.value as LessonFormat,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      >
                        <option value="video">Video Lesson</option>
                        <option value="pdf">PDF Document</option>
                        <option value="notes">Reading Notes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">
                        Video Source Type
                      </label>
                      <select
                        value={formState.videoType || 'youtube'}
                        onChange={(e) =>
                          setFormState({ ...formState, videoType: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      >
                        <option value="youtube">YouTube URL</option>
                        <option value="upload">Uploaded MP4 (Cloudinary)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Video URL or Upload MP4
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formState.videoUrl || ''}
                        onChange={(e) => setFormState({ ...formState, videoUrl: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        placeholder="https://youtube.com/... or Cloudinary MP4 URL"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingMedia === 'video' ? 'Uploading...' : 'Upload MP4'}
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e, 'video')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      PDF Document URL or Upload PDF
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formState.documentUrl || ''}
                        onChange={(e) => setFormState({ ...formState, documentUrl: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        placeholder="https://.../guide.pdf"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingMedia === 'document' ? 'Uploading...' : 'Upload PDF'}
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e, 'document')}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Reading Notes / Lesson Content
                    </label>
                    <textarea
                      rows={4}
                      value={formState.documentContent || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, documentContent: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      placeholder="Write structured study notes..."
                    />
                  </div>

                  {/* Admin Synced Video Transcript Editor */}
                  <AdminTranscriptEditor
                    videoId={editingActivityId}
                    videoUrl={formState.videoUrl}
                    videoType={formState.videoType}
                    cues={Array.isArray(formState.transcript) ? formState.transcript : []}
                    transcriptStatus={formState.transcriptStatus}
                    transcriptError={formState.transcriptError}
                    onChange={(cues) => setFormState({ ...formState, transcript: cues })}
                    onStatusChange={(st, errMsg) =>
                      setFormState((prev) => ({
                        ...prev,
                        transcriptStatus: st,
                        transcriptError: errMsg || '',
                      }))
                    }
                    onNotify={notify}
                  />
                </div>
              )}

              {/* ── TYPE B: CHECK QUIZ SPECIFIC FIELDS ── */}
              {formState.type === 'CHECK' && (
                <div className="space-y-4 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          Pass Percentage (%)
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={100}
                          value={formState.passPercentage ?? 70}
                          onChange={(e) =>
                            setFormState({ ...formState, passPercentage: Number(e.target.value) })
                          }
                          className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          Max Attempts
                        </label>
                        <input
                          type="number"
                          min={1}
                          defaultValue={5}
                          className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateAiQuiz}
                      disabled={generatingQuizAi}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B537D] text-white text-xs font-semibold hover:bg-[#084163] disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {generatingQuizAi ? 'Generating...' : 'Auto-Generate Questions (AI)'}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(formState.quizQuestions || []).map((q, qIdx) => (
                      <div key={qIdx} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#172B4D]">Question {qIdx + 1}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...(formState.quizQuestions || [])];
                              next.splice(qIdx, 1);
                              setFormState({ ...formState, quizQuestions: next });
                            }}
                            className="text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) => {
                            const next = [...(formState.quizQuestions || [])];
                            next[qIdx] = { ...next[qIdx], question: e.target.value };
                            setFormState({ ...formState, quizQuestions: next });
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                          placeholder="Enter quiz question prompt"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct_q_${qIdx}`}
                                checked={q.correctAnswer === oIdx}
                                onChange={() => {
                                  const next = [...(formState.quizQuestions || [])];
                                  next[qIdx] = { ...next[qIdx], correctAnswer: oIdx };
                                  setFormState({ ...formState, quizQuestions: next });
                                }}
                                className="w-3.5 h-3.5 accent-[#0B537D] cursor-pointer"
                                title="Mark as correct answer"
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...(formState.quizQuestions || [])];
                                  const opts = [...next[qIdx].options];
                                  opts[oIdx] = e.target.value;
                                  next[qIdx] = { ...next[qIdx], options: opts };
                                  setFormState({ ...formState, quizQuestions: next });
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                                placeholder={`Option ${oIdx + 1}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setFormState({
                          ...formState,
                          quizQuestions: [
                            ...(formState.quizQuestions || []),
                            {
                              question: '',
                              options: ['Option A', 'Option B', 'Option C', 'Option D'],
                              correctAnswer: 0,
                              explanation: '',
                            },
                          ],
                        })
                      }
                      className="w-full py-2 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:bg-white cursor-pointer"
                    >
                      + Add Multiple Choice Question
                    </button>
                  </div>
                </div>
              )}

              {/* ── TYPE C: COMPLETION BADGE FIELDS ── */}
              {formState.type === 'COMPLETION' && (
                <div className="space-y-4 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Badge Title *
                    </label>
                    <input
                      type="text"
                      value={formState.badgeTitle || ''}
                      onChange={(e) => setFormState({ ...formState, badgeTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      placeholder="e.g. Introduction to Image Generation Badge"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Badge Description
                    </label>
                    <textarea
                      rows={2}
                      value={formState.badgeDescription || ''}
                      onChange={(e) =>
                        setFormState({ ...formState, badgeDescription: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      placeholder="Awarded for successfully completing all required lessons and knowledge check quizzes."
                    />
                  </div>

                  {/* Badge Image Upload (Cloudinary) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Badge Custom Emblem Image
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formState.badgeImageUrl || ''}
                        onChange={(e) => setFormState({ ...formState, badgeImageUrl: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        placeholder="https://... or upload custom badge image"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingMedia === 'badge' ? 'Uploading...' : 'Upload Badge'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadMedia(e, 'badge')}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Live Visual Badge Design Preview Card */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Live Student Badge Preview Card
                    </span>
                    <div className="w-16 h-16 rounded-full bg-[#EEF4FC] text-[#0B537D] flex items-center justify-center mx-auto shadow-inner">
                      {formState.badgeImageUrl ? (
                        <img
                          src={formState.badgeImageUrl}
                          alt="Badge"
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <Trophy className="w-8 h-8 text-[#0B537D]" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#172B4D]">
                        {formState.badgeTitle || `${selectedCourseMeta?.title || 'Course'} Badge`}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        {formState.badgeDescription || 'Confirm all required activities completed.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TYPE D: SURVEY FIELDS ── */}
              {formState.type === 'SURVEY' && (
                <div className="space-y-3 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 text-xs">
                  <p className="text-slate-600">
                    The Survey activity automatically provides students with an interactive 1–5 Star Rating, Clarity Selection, and Feedback Text area. Responses will appear in the Survey tab.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingActivity}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B537D] text-white text-xs sm:text-sm font-semibold hover:bg-[#084163] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingActivity ? 'Saving...' : editingActivityId ? 'Save Changes' : 'Create Activity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: STUDENT PORTAL LIVE PREVIEW MODAL
      ========================================================================= */}
      {previewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#F5F7FA] rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 shadow-2xl flex flex-col">
            {/* Preview Top Bar */}
            <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between rounded-t-3xl shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-[#172B4D] uppercase tracking-wider">
                  Live Student Portal Preview — {previewType} View
                </span>
              </div>
              <button
                onClick={() => setPreviewModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Body */}
            <div className="p-4 sm:p-8 flex-1 overflow-y-auto space-y-6 bg-[#F8FAFD]">
              {/* PREVIEW: LEARNING PATH (matching Image 1) */}
              {previewType === 'PATH' && (
                <div className="space-y-6">
                  {/* Crimson Template Hero Card */}
                  <div
                    className="rounded-2xl sm:rounded-3xl text-white p-4 sm:p-8 shadow-xl relative overflow-hidden border border-red-500/20"
                    style={{
                      backgroundColor: '#150307',
                      backgroundImage: `url('/hero-banner-template.jpg')`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'right center',
                      backgroundRepeat: 'no-repeat',
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#140306] via-[#140306]/80 to-transparent pointer-events-none" />
                    <div className="relative z-10">
                      <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-rose-100 text-xs font-semibold backdrop-blur-md border border-white/10 mb-3">
                        Path
                      </span>
                      <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
                        {previewTargetData?.title || 'Learning Path'}
                      </h1>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-rose-200 mt-2 font-medium">
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">Managed by {previewTargetData?.managedBy || 'INGAGE EDUTECH'}</span>
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">{(previewTargetData?.courses || []).length} courses</span>
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">{previewTargetData?.level || 'Intermediate'}</span>
                      </div>

                      <div className="mt-6 rounded-full border border-red-500/30 bg-black/60 backdrop-blur-md p-1.5 sm:p-2 flex items-center gap-2 sm:gap-3 max-w-lg">
                        <button className="px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-white text-[#150307] text-xs font-bold shadow-xs shrink-0">
                          → Start Learning Path
                        </button>
                        <div className="flex-1 h-2 rounded-full bg-black/60 overflow-hidden min-w-[40px]">
                          <div className="h-full bg-gradient-to-r from-red-600 to-amber-500 w-1/3" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Outlined Contents */}
                  <div className="relative inline-flex items-center w-full sm:w-auto">
                    <span className="absolute -top-2.5 left-4 px-1.5 bg-[#F8FAFD] text-[11px] font-normal text-[#5F6368] leading-none pointer-events-none z-10">
                      Contents
                    </span>
                    <div className="w-full sm:w-auto min-w-0 sm:min-w-[260px] max-w-full appearance-none bg-transparent border border-[#747775] rounded-full px-4 sm:px-5 py-2 text-xs sm:text-sm font-normal text-[#1F1F1F]">
                      Overview
                    </div>
                  </div>

                  {/* Course Cards Grid */}
                  <div className="space-y-3">
                    <p className="text-xs text-[#3C4043] leading-relaxed">
                      {previewTargetData?.description || 'A Generative AI Learning Path with a technical focus, built for App Developers, Machine Learning Engineers, and Data Scientists.'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                      {(previewTargetData?.courses || []).map((c: any, i: number) => (
                        <div key={i} className="bg-white p-5 rounded-[20px] border border-[#E0E2E5] space-y-2.5 shadow-2xs">
                          <div className="flex items-center gap-1.5 text-xs text-[#1F1F1F]">
                            <FourPetalGlyph className="w-3 h-3" />
                            <span>Course</span>
                          </div>
                          <h4 className="font-medium text-sm text-[#1F1F1F] leading-snug">{c.title}</h4>
                          <div className="pt-2 text-xs text-[#5F6368] flex items-center justify-between">
                            <span>{c.duration || '30 minutes'}</span>
                            <span className="w-7 h-7 rounded-full bg-[#C2E7FF] text-[#001D35] flex items-center justify-center text-xs">→</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* PREVIEW: COURSE OVERVIEW (matching Image 2) */}
              {previewType === 'COURSE' && (
                <div className="space-y-6">
                  <div
                    className="rounded-2xl sm:rounded-3xl text-white p-4 sm:p-8 shadow-xl relative overflow-hidden border border-red-500/20"
                    style={{
                      backgroundColor: '#150307',
                      backgroundImage: `url('/hero-banner-template.jpg')`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'right center',
                      backgroundRepeat: 'no-repeat',
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#140306] via-[#140306]/80 to-transparent pointer-events-none" />
                    <div className="relative z-10">
                      <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-rose-100 text-xs font-semibold backdrop-blur-md border border-white/10 mb-2">
                        Course
                      </span>
                      <h2 className="text-xl sm:text-3xl font-bold tracking-tight">
                        {previewTargetData?.title || 'Course Overview'}
                      </h2>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-rose-200 mt-2 font-medium">
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">{previewTargetData?.duration || '30 minutes'}</span>
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">{previewTargetData?.level || 'Introductory'}</span>
                        <span className="px-2.5 sm:px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs">{previewTargetData?.points || 50} pts</span>
                      </div>
                    </div>
                  </div>

                  {/* Activity Cards (Image 2 style) */}
                  <div className="space-y-3">
                    <p className="text-xs text-[#3C4043] leading-relaxed">
                      {previewTargetData?.description || 'This course introduces diffusion models, a family of machine learning models that recently showed promise in the image generation space.'}
                    </p>
                    <p className="text-xs font-normal text-[#1F1F1F]">Earn a badge today!</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <div className="bg-white p-5 rounded-[20px] border border-[#E0E2E5] space-y-2 shadow-2xs">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#1F1F1F]">
                          <span className="w-2 h-2 rounded-full bg-[#1F1F1F]" />
                          <span>Lesson</span>
                        </span>
                        <h5 className="font-medium text-sm text-[#1F1F1F]">Introduction to Image Generation</h5>
                      </div>
                      <div className="bg-white p-5 rounded-[20px] border border-[#E0E2E5] space-y-2 shadow-2xs">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#1F1F1F]">
                            <span className="w-2 h-2 rounded-full bg-[#1F1F1F]" />
                            <span>Check</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#CBF0CC] text-[#0F5B28] text-[10px] font-medium">Required</span>
                        </div>
                        <h5 className="font-medium text-sm text-[#1F1F1F]">Introduction to Image Generation: Quiz</h5>
                      </div>
                      <div className="bg-white p-5 rounded-[20px] border border-[#E0E2E5] text-center space-y-2 shadow-2xs flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center">
                          <Check className="w-6 h-6 stroke-[2.5]" />
                        </div>
                        <h5 className="font-medium text-sm text-[#1F1F1F]">Completion</h5>
                        <p className="text-[11px] text-[#5F6368]">Confirms all required activities are complete</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PREVIEW: LESSON (matching Image 3) */}
              {previewType === 'LESSON' && (
                <div className="bg-white p-6 rounded-2xl border border-[#E0E2E5] space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#5F6368]">
                    <span>Home &gt; Advanced: Generative AI for Developers &gt; {previewTargetData?.title}</span>
                    <span className="px-3 py-1 rounded-full border border-[#747775] text-[#1F1F1F]">Get started</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
                    <div className="md:col-span-7 aspect-video bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-2xs">
                      <div className="text-xs font-medium text-slate-700">Google Cloud</div>
                      <div className="text-xl font-normal text-[#1F1F1F] leading-tight">
                        {previewTargetData?.title || 'Introduction to Image Generation'}
                      </div>
                      <div className="text-[11px] text-[#5F6368]">
                        <div>Kyle Steckler</div>
                        <div>Machine Learning Engineer, Google Cloud</div>
                      </div>
                    </div>

                    <div className="md:col-span-5 space-y-2 text-xs">
                      <h4 className="font-medium text-sm text-[#1F1F1F]">Transcript</h4>
                      <div className="divide-y divide-[#F1F3F4] text-xs">
                        <div className="py-2 border-l-4 border-[#1A73E8] bg-[#F0F6FF] pl-2 flex gap-2">
                          <span className="text-[#1A73E8] font-mono">00:00</span>
                          <span>Hi. My name is Kyle Steckler...</span>
                        </div>
                        <div className="py-2 pl-2 flex gap-2 text-[#5F6368]">
                          <span className="text-[#1A73E8] font-mono">00:06</span>
                          <span>In this talk we're going to dive into an introduction...</span>
                        </div>
                        <div className="py-2 pl-2 flex gap-2 text-[#5F6368]">
                          <span className="text-[#1A73E8] font-mono">00:19</span>
                          <span>With that said, image generation has long been a field...</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PREVIEW: CHECK QUIZ (matching Image 4) */}
              {previewType === 'CHECK' && (
                <div className="bg-white p-8 rounded-2xl border border-[#E0E2E5] space-y-6 max-w-xl mx-auto">
                  <div className="space-y-1">
                    <h3 className="text-2xl font-normal text-[#1F1F1F]">{previewTargetData?.title || 'Introduction to Image Generation: Quiz'}</h3>
                    <p className="text-xs text-[#5F6368]">Passing score: {previewTargetData?.passPercentage || 80}%</p>
                  </div>
                  <div className="space-y-6 pt-2">
                    <div className="space-y-2">
                      <div className="text-sm font-normal text-[#1F1F1F]">1. What is the process of forward diffusion?</div>
                      <div className="space-y-2 pl-4 text-xs text-[#3C4043]">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="prev_q1" />
                          <span>Start with a clean image and add noise randomly</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="prev_q1" />
                          <span>Start with a clean image and add noise iteratively</span>
                        </label>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-normal text-[#1F1F1F]">2. What is the name of the model family?</div>
                      <div className="space-y-2 pl-4 text-xs text-[#3C4043]">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="prev_q2" />
                          <span>Generative adversarial networks</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="prev_q2" defaultChecked />
                          <span>Diffusion models</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PREVIEW: COMPLETION BADGE (matching Image 2 card) */}
              {previewType === 'COMPLETION' && (
                <div className="bg-white p-8 rounded-[24px] border border-[#E0E2E5] text-center space-y-4 max-w-md mx-auto shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-[#E8F0FE] text-[#1967D2] flex items-center justify-center mx-auto">
                    <Check className="w-8 h-8 stroke-[2.5]" />
                  </div>
                  <h3 className="text-xl font-normal text-[#1F1F1F]">
                    {previewTargetData?.badgeTitle || 'Completion'}
                  </h3>
                  <p className="text-xs text-[#5F6368]">
                    {previewTargetData?.badgeDescription || 'Confirms all required activities are complete.'}
                  </p>
                  <button className="px-6 py-2 rounded-full bg-[#004A77] text-white text-xs font-medium">
                    Claim Badge & Certificate
                  </button>
                </div>
              )}

              {/* PREVIEW: SURVEY */}
              {previewType === 'SURVEY' && (
                <div className="bg-white p-6 rounded-2xl border border-[#E0E2E5] space-y-4 max-w-md mx-auto text-xs">
                  <h3 className="text-lg font-normal text-[#1F1F1F]">{previewTargetData?.title || 'Course Survey'}</h3>
                  <div className="space-y-2">
                    <label className="font-normal text-[#1F1F1F]">1. Overall Rating:</label>
                    <div className="flex gap-1 text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="font-normal text-[#1F1F1F]">2. Feedback:</label>
                    <textarea rows={3} className="w-full p-2.5 rounded-xl border border-[#747775]" placeholder="Share your suggestions..." />
                  </div>
                </div>
              )}
            </div>

            {/* Preview Footer */}
            <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-end rounded-b-3xl shrink-0">
              <button
                onClick={() => setPreviewModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: VISUAL LESSON CARDS ARRANGER (MANUAL REORDERING IN ADMIN PORTAL)
      ========================================================================= */}
      {visualArrangerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white w-full max-w-5xl rounded-[28px] shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div>
                <h2 className="text-lg font-bold text-[#172B4D] flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-[#0B537D]" />
                  <span>Manual Lesson Cards Arrangement</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Arrange lesson cards in the exact order students will see them. Drag cards, jump slots, or use move controls.
                </p>
              </div>
              <button
                onClick={() => setVisualArrangerOpen(false)}
                className="p-2 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer transition"
                title="Close Arranger"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cards Grid Container */}
            <div className="p-6 overflow-y-auto flex-1 bg-slate-100/70">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activities.map((act, idx) => (
                  <div
                    key={act.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedActivityIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverActivityIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverActivityIdx === idx) setDragOverActivityIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropActivity(idx);
                    }}
                    className={`group relative bg-white rounded-[24px] border p-5 shadow-xs transition-all flex flex-col justify-between min-h-[180px] ${
                      dragOverActivityIdx === idx
                        ? 'border-2 border-dashed border-[#0B537D] bg-blue-50/60 scale-[1.02]'
                        : 'border-[#E0E2E5] hover:border-slate-300 hover:shadow-md'
                    }`}
                  >
                    {/* Top Row: Slot # + Type + Move Buttons */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing rounded hover:bg-slate-100"
                            title="Drag card to move"
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>
                          <span className="w-6 h-6 rounded-full bg-[#0B537D] text-white text-xs font-bold flex items-center justify-center shadow-xs">
                            {idx + 1}
                          </span>
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                            {act.type}
                          </span>
                          {act.isRequired && (
                            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                              Required
                            </span>
                          )}
                        </div>

                        {/* Step move arrows */}
                        <div className="flex items-center gap-0.5 bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                          <button
                            disabled={idx === 0}
                            onClick={() => handleMoveActivity(idx, -1)}
                            className="p-1 hover:bg-white rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                            title="Move Earlier in Course"
                          >
                            <ArrowUp className="w-3.5 h-3.5 -rotate-45" />
                          </button>
                          <button
                            disabled={idx === activities.length - 1}
                            onClick={() => handleMoveActivity(idx, 1)}
                            className="p-1 hover:bg-white rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                            title="Move Later in Course"
                          >
                            <ArrowDown className="w-3.5 h-3.5 -rotate-45" />
                          </button>
                        </div>
                      </div>

                      {/* Title & Duration */}
                      <h4 className="font-medium text-sm text-[#1F1F1F] line-clamp-2 leading-snug">
                        {act.title}
                      </h4>
                      <p className="text-xs text-[#5F6368] mt-1">
                        {act.duration || '15 minutes'}
                      </p>
                    </div>

                    {/* Bottom Quick Slot Selector */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mt-3">
                      <span>Jump to slot:</span>
                      <select
                        value={idx + 1}
                        onChange={(e) => handleMoveActivityToPosition(idx, Number(e.target.value) - 1)}
                        className="bg-blue-50 border border-blue-200 text-[#0B537D] font-bold rounded-lg px-2 py-0.5 text-xs cursor-pointer hover:bg-blue-100 focus:outline-none"
                      >
                        {activities.map((_, i) => (
                          <option key={i} value={i + 1}>
                            Slot #{i + 1}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between">
              <span className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                Arrangement order automatically synced and saved in Firestore.
              </span>
              <button
                onClick={() => setVisualArrangerOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#0B537D] hover:bg-[#084163] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shadow-xs"
              >
                Done Arranging
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningPathStudioPage;
