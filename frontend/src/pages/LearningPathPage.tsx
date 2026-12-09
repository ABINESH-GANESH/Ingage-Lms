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
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Move,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  getLearningPathBySlugOrId,
  LEARNING_UPDATED_EVENT,
  LearningPathDetailDTO,
  CourseOverviewDTO,
  updateStudioPath,
  createStudioCourse,
  updateStudioCourse,
  getStudioCourses,
  assignCourseToPath,
  removeCourseFromPath,
  reorderPathCourses,
  togglePathPublish,
  deleteStudioPath,
  notifyLearningUpdated,
} from '../api/learningWorkflowApi';
import { uploadMediaFile } from '../api/adminApi';
import { useAppSelector } from '../store/hooks';
import { CHAMFER_OCTAGON_CLIP, ChamferCornerBrackets } from '../components/scifi-grid/OctagonCard';
import { useToast } from '../components/toast/useToast.js';

interface LearningPathPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

const formatRelativeDate = (dateStr?: string) => {
  if (!dateStr) return 'about 1 year';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'about 1 year';
  const diffDays = Math.max(0, Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24)));
  if (diffDays < 1) return 'today';
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'}`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `about ${months} month${months === 1 ? '' : 's'}`;
  const years = Math.floor(months / 12);
  return `about ${years} year${years === 1 ? '' : 's'}`;
};

// 4 rounded tiles matching Google Skills "Path" and "Course" glyph
export const FourPetalGlyph: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
    <rect x="2" y="2" width="5" height="5" rx="1.5" />
    <rect x="9" y="2" width="5" height="5" rx="1.5" />
    <rect x="2" y="9" width="5" height="5" rx="1.5" />
    <rect x="9" y="9" width="5" height="5" rx="1.5" />
  </svg>
);

// 8-scalloped floral badge matching the top-right emblem in Google Skills
export const GoogleSkillsFloralBadge: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={className} aria-hidden="true">
    <circle cx="50" cy="22" r="18" />
    <circle cx="50" cy="78" r="18" />
    <circle cx="22" cy="50" r="18" />
    <circle cx="78" cy="50" r="18" />
    <circle cx="30" cy="30" r="18" />
    <circle cx="70" cy="30" r="18" />
    <circle cx="30" cy="70" r="18" />
    <circle cx="70" cy="70" r="18" />
    <rect x="26" y="26" width="48" height="48" rx="8" />
  </svg>
);

// Note/pen icon matching Google Skills "Send feedback"
export const PencilFeedbackIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

export const LearningPathPage: React.FC<LearningPathPageProps> = ({ slug, onNavigate }) => {
  const { user } = useAppSelector((s) => s.auth);
  const isAdmin = Boolean(
    user &&
    ['admin', 'super_admin', 'role_admin', 'instructor'].includes(String(user.role).toLowerCase()) &&
    !['student', 'learner'].includes(String(user.role).toLowerCase())
  );

  const [pathData, setPathData] = useState<LearningPathDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedContentsSlug, setSelectedContentsSlug] = useState<string>('overview');
  const { showToast: globalShowToast } = useToast();

  // Admin Studio Mode States
  const [isPreviewingAsStudent, setIsPreviewingAsStudent] = useState(false);
  const [editPathModalOpen, setEditPathModalOpen] = useState(false);
  const [addCourseModalOpen, setAddCourseModalOpen] = useState(false);
  const [savingPath, setSavingPath] = useState(false);
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [allAvailableCourses, setAllAvailableCourses] = useState<any[]>([]);
  const [loadingCoursesList, setLoadingCoursesList] = useState(false);
  const [addCourseTab, setAddCourseTab] = useState<'create' | 'attach'>('create');
  const [uploadingCover, setUploadingCover] = useState(false);

  // Edit Path Form State
  const [pathForm, setPathForm] = useState({
    title: '',
    description: '',
    managedBy: '',
    level: 'Intermediate',
    coverImage: '',
    objectivesText: '',
    published: false,
  });

  // Create Course Form State
  const [newCourseForm, setNewCourseForm] = useState({
    title: '',
    description: '',
    duration: '30 minutes',
    level: 'Introductory',
    points: 10,
    instructorName: '',
    objectivesText: '',
    thumbnail: '',
    published: true,
  });
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  // Edit Course Form State
  const [editCourseModalOpen, setEditCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseForm, setEditCourseForm] = useState({
    title: '',
    description: '',
    duration: '30 minutes',
    level: 'Introductory',
    points: 10,
    instructorName: '',
    thumbnail: '',
    published: true,
    price: 0,
  });
  const [savingEditCourse, setSavingEditCourse] = useState(false);
  const [uploadingEditThumbnail, setUploadingEditThumbnail] = useState(false);
  const editThumbnailInputRef = useRef<HTMLInputElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    globalShowToast(text, { type });
  };

  const fetchPath = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      const data = await getLearningPathBySlugOrId(slug);
      setPathData(data);
      if (data) {
        setPathForm({
          title: data.title || '',
          description: data.description || '',
          managedBy: data.managedBy || 'INGAGE EDUTECH',
          level: (data as any).level || 'Intermediate',
          coverImage: (data as any).coverImage || '',
          objectivesText: Array.isArray((data as any).learningObjectives)
            ? (data as any).learningObjectives.join('\n')
            : '',
          published: Boolean(data.published),
        });
      }
    } catch (err: any) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Unable to load learning path details.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [slug]);

  useEffect(() => {
    fetchPath(false);
    const handler = () => fetchPath(true);
    window.addEventListener(LEARNING_UPDATED_EVENT, handler);
    return () => window.removeEventListener(LEARNING_UPDATED_EVENT, handler);
  }, [fetchPath]);

  // Load all system courses for "Attach Existing Course" tab
  const loadAvailableCourses = async () => {
    try {
      setLoadingCoursesList(true);
      const list = await getStudioCourses();
      setAllAvailableCourses(list || []);
    } catch {
      // fallback
    } finally {
      setLoadingCoursesList(false);
    }
  };

  const handleOpenCourse = (course: CourseOverviewDTO) => {
    if (!pathData) return;
    onNavigate(`/courses/${course.slug || course.id}/learn?path=${encodeURIComponent(pathData.slug)}`);
  };

  const handleStartOrContinue = () => {
    if (!pathData) return;
    if (pathData.resumeCourseSlug && pathData.resumeActivityId) {
      onNavigate(
        `/courses/${pathData.resumeCourseSlug}/activities/${pathData.resumeActivityId}?path=${encodeURIComponent(pathData.slug)}`
      );
    } else if (pathData.courses.length > 0) {
      handleOpenCourse(pathData.courses[0]);
    }
  };

  const handleContentsChange = (val: string) => {
    setSelectedContentsSlug(val);
    if (val !== 'overview' && pathData) {
      const target = pathData.courses.find((c) => c.slug === val || c.id === val);
      if (target) handleOpenCourse(target);
    }
  };

  const handleFeedbackClick = () => {
    if (!pathData) return;
    const courseWithSurvey = pathData.courses.find((c) =>
      c.activities?.some((a) => a.type === 'SURVEY' && !a.isLocked)
    );
    const surveyAct = courseWithSurvey?.activities?.find((a) => a.type === 'SURVEY' && !a.isLocked);
    if (courseWithSurvey && surveyAct) {
      onNavigate(
        `/courses/${courseWithSurvey.slug}/activities/${surveyAct.id}?path=${encodeURIComponent(pathData.slug)}`
      );
    } else if (pathData.courses[0]) {
      handleOpenCourse(pathData.courses[0]);
    }
  };

  // ---------------- ADMIN ACTIONS ----------------
  const handleTogglePublish = async () => {
    if (!pathData) return;
    try {
      const nextStatus = !pathData.published;
      await togglePathPublish(pathData.id, nextStatus);
      showToast(nextStatus ? 'Learning Path published successfully!' : 'Learning Path saved as Draft.');
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Could not update publication status.', 'error');
    }
  };

  const handleSavePath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pathData) return;
    try {
      setSavingPath(true);
      const objectives = pathForm.objectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await updateStudioPath(pathData.id, {
        title: pathForm.title,
        description: pathForm.description,
        managedBy: pathForm.managedBy,
        level: pathForm.level,
        coverImage: pathForm.coverImage,
        objectives: objectives,
        published: pathForm.published,
      });

      showToast('Learning path details updated!');
      setEditPathModalOpen(false);
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update path.', 'error');
    } finally {
      setSavingPath(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCover(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setPathForm((p) => ({ ...p, coverImage: res.fileUrl }));
      showToast('Cover image uploaded to Cloudinary!');
    } catch {
      showToast('Failed to upload image.', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pathData) return;
    try {
      setCreatingCourse(true);
      const objectives = newCourseForm.objectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await createStudioCourse({
        title: newCourseForm.title,
        description: newCourseForm.description,
        duration: newCourseForm.duration,
        level: newCourseForm.level,
        points: Number(newCourseForm.points) || 10,
        instructorName: newCourseForm.instructorName || user?.name || 'Faculty',
        objectives: objectives,
        thumbnail: newCourseForm.thumbnail,
        published: newCourseForm.published,
        pathId: pathData.id,
      });

      showToast(`Course "${newCourseForm.title}" created & added to path!`);
      setAddCourseModalOpen(false);
      setNewCourseForm({
        title: '',
        description: '',
        duration: '30 minutes',
        level: 'Introductory',
        points: 10,
        instructorName: '',
        objectivesText: '',
        thumbnail: '',
        published: true,
      });
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to create course.', 'error');
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingThumbnail(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setNewCourseForm((c) => ({ ...c, thumbnail: res.fileUrl }));
      showToast('Course thumbnail uploaded!');
    } catch {
      showToast('Thumbnail upload failed.', 'error');
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const handleAttachExistingCourse = async (courseId: string) => {
    if (!pathData) return;
    try {
      await assignCourseToPath(pathData.id, courseId);
      showToast('Course assigned to path!');
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to attach course.', 'error');
    }
  };

  const handleRemoveCourse = async (courseId: string, courseTitle: string) => {
    if (!pathData) return;
    if (!window.confirm(`Are you sure you want to remove "${courseTitle}" from this learning path?`)) {
      return;
    }
    try {
      await removeCourseFromPath(pathData.id, courseId);
      showToast('Course removed from this path.');
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to remove course.', 'error');
    }
  };

  const handleReorderCourse = async (fromIdx: number, direction: 'up' | 'down') => {
    if (!pathData) return;
    const toIdx = direction === 'up' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= pathData.courses.length) return;

    const list = [...pathData.courses];
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);

    // optimistic update
    setPathData((prev) => (prev ? { ...prev, courses: list } : prev));

    try {
      const ids = list.map((c) => c.id);
      await reorderPathCourses(pathData.id, ids);
      showToast('Course order updated!');
      notifyLearningUpdated();
    } catch {
      await fetchPath();
      showToast('Failed to update course order.', 'error');
    }
  };

  const handleOpenEditCourse = (course: CourseOverviewDTO) => {
    setEditingCourseId(course.id);
    setEditCourseForm({
      title: course.title || '',
      description: course.description || course.shortDescription || '',
      duration: course.duration || '30 minutes',
      level: course.level || 'Intermediate',
      points: course.points || 10,
      instructorName: course.instructor || '',
      thumbnail: course.thumbnail || '',
      published: Boolean(course.published),
      price: Number(course.price || 0),
    });
    setEditCourseModalOpen(true);
  };

  const handleEditThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingEditThumbnail(true);
      const res = await uploadMediaFile(file, 'thumbnail');
      setEditCourseForm((c) => ({ ...c, thumbnail: res.fileUrl }));
      showToast('Course thumbnail uploaded!');
    } catch {
      showToast('Thumbnail upload failed.', 'error');
    } finally {
      setUploadingEditThumbnail(false);
    }
  };

  const handleSaveEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourseId) return;
    try {
      setSavingEditCourse(true);
      await updateStudioCourse(editingCourseId, {
        title: editCourseForm.title.trim(),
        description: editCourseForm.description.trim(),
        duration: editCourseForm.duration,
        level: editCourseForm.level,
        points: Number(editCourseForm.points) || 10,
        instructorName: editCourseForm.instructorName,
        thumbnail: editCourseForm.thumbnail,
        published: editCourseForm.published,
        price: Number(editCourseForm.price) || 0,
        isFree: Number(editCourseForm.price || 0) === 0,
      });

      showToast(`Course "${editCourseForm.title}" updated successfully!`);
      setEditCourseModalOpen(false);
      await fetchPath();
      notifyLearningUpdated();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to update course.', 'error');
    } finally {
      setSavingEditCourse(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
          <div className="h-5 w-56 bg-slate-200 rounded" />
          <div className="h-52 bg-[#001D3D]/90 rounded-[28px]" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-60 bg-white rounded-[24px] border border-slate-200" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !pathData) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-slate-200 p-8 text-center shadow-xs">
          <h2 className="text-xl font-medium text-[#1F1F1F] mb-2">Learning Path Unavailable</h2>
          <p className="text-sm text-[#5F6368] mb-6">{error || 'This learning path could not be found.'}</p>
          <button
            onClick={() => onNavigate(slug ? `/roles/${encodeURIComponent(slug)}` : '/careers')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#001D3D] text-white text-sm font-medium hover:bg-[#0A2D54] transition-colors cursor-pointer"
          >
            Browse Learning Paths
          </button>
        </div>
      </div>
    );
  }

  const hasStarted = pathData.completedActivities > 0;
  const isCompleted = pathData.overallProgressPercentage === 100 && pathData.totalActivities > 0;
  const progressWidth = Math.max(0, Math.min(100, pathData.overallProgressPercentage || 0));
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
              <span className="text-slate-300 hidden md:inline">• Editing "{pathData.title}"</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditPathModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit Path
              </button>

              <button
                onClick={() => {
                  setAddCourseModalOpen(true);
                  loadAvailableCourses();
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#004A77] hover:bg-[#003B60] text-white font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> + Add Course
              </button>

              <button
                onClick={handleTogglePublish}
                className={`px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  pathData.published
                    ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35 border border-emerald-500/40'
                    : 'bg-amber-500/25 text-amber-200 hover:bg-amber-500/35 border border-amber-500/40'
                }`}
              >
                {pathData.published ? '● Published' : '○ Draft'}
              </button>

              <button
                onClick={() => onNavigate('/admin/studio')}
                className="px-3 py-1.5 rounded-lg bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-400/40 font-medium flex items-center gap-1.5 transition-colors cursor-pointer text-xs"
                title="Arrange courses and activities in the Admin Studio"
              >
                <Move className="w-3.5 h-3.5" /> Arrange in Admin Portal
              </button>

              <button
                onClick={() => setIsPreviewingAsStudent(true)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Preview this exact page as a student"
              >
                <Eye className="w-3.5 h-3.5" /> Preview as Student
              </button>

              <button
                onClick={() => onNavigate('/admin/learning-paths')}
                className="px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer text-xs"
              >
                Dashboard →
              </button>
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
              <span>Student Preview Mode: This is how regular students see this Learning Path.</span>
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
            <button
              onClick={() => onNavigate(`/roles/${encodeURIComponent(pathData.slug || slug)}`)}
              className="hover:text-[#1F1F1F] transition-colors shrink-0 cursor-pointer"
            >
              Paths
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#80868B] shrink-0" />
            <span className="text-[#1F1F1F] font-normal truncate max-w-[180px] sm:max-w-none">
              {pathData.title}
            </span>
          </nav>

          {/* Admin Edit Shortcut directly in breadcrumb bar */}
          {showAdminControls && (
            <button
              onClick={() => setEditPathModalOpen(true)}
              className="text-xs text-[#004A77] hover:underline flex items-center gap-1 font-medium cursor-pointer shrink-0"
            >
              <Edit2 className="w-3 h-3" /> Edit Path
            </button>
          )}
        </div>
      </div>

      {/* 2. Main Container */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-2 space-y-5 sm:space-y-6">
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
                    <radialGradient id="rubyGlowPath" cx="50%" cy="40%" r="60%">
                      <stop offset="0%" stopColor="#ff4d6d" stopOpacity="0.95" />
                      <stop offset="60%" stopColor="#c9184a" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#590d22" stopOpacity="0.75" />
                    </radialGradient>
                    <linearGradient id="rubyHighlightPath" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="#ff758f" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#800f2f" stopOpacity="0.9" />
                    </linearGradient>
                  </defs>
                  {/* 4 Petals forming glass crystal clover */}
                  <path
                    d="M 50 15 C 38 15 32 26 40 38 C 28 30 17 36 17 48 C 17 60 28 66 40 58 C 32 70 38 81 50 81 C 62 81 68 70 60 58 C 72 66 83 60 83 48 C 83 36 72 30 60 38 C 68 26 62 15 50 15 Z"
                    fill="url(#rubyGlowPath)"
                    stroke="url(#rubyHighlightPath)"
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
                  <span>Path</span>
                </div>

                {showAdminControls && (
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                      pathData.published
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                    }`}
                  >
                    {pathData.published ? 'Published' : 'Draft'}
                  </span>
                )}
              </div>

              {/* Title + Direct Admin Pencil Icon */}
              <div className="flex items-center gap-2 sm:gap-3">
                <h1 className="text-xl sm:text-3xl font-medium tracking-tight text-white leading-tight">
                  {pathData.title}
                </h1>
                {showAdminControls && (
                  <button
                    onClick={() => setEditPathModalOpen(true)}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                    title="Edit path title and details"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Metadata Pills Row (matching template glass pills) */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5 text-xs">
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  Managed by {pathData.managedBy || 'INGAGE EDUTECH'}
                </span>
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  {pathData.totalActivities} activities
                </span>
                <span className="px-2.5 sm:px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-rose-100/90 font-medium backdrop-blur-md shadow-2xs text-[11px] sm:text-xs">
                  Last updated {formatRelativeDate(pathData.updatedAt)}
                </span>
              </div>
            </div>

            {/* Bottom Row: Unified Capsule matching template (Start button + glowing red/amber progress bar + star box) */}
            <div className="relative z-10 mt-6 sm:mt-8 rounded-full border border-red-500/30 bg-black/60 backdrop-blur-md p-1.5 sm:p-2 flex items-center gap-2 sm:gap-3 shadow-inner max-w-full">
              <button
                onClick={handleStartOrContinue}
                disabled={pathData.courses.length === 0}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-1.5 sm:py-2 rounded-full bg-white text-[#150307] hover:bg-slate-100 text-xs sm:text-sm font-semibold shadow-md transition-all shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <ArrowRight className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-[#150307]" />
                <span>{isCompleted ? 'Review' : hasStarted ? 'Continue' : 'Start'}</span>
              </button>

              {/* Glowing Neon Red Progress Track */}
              <div
                className="flex-1 h-2 rounded-full bg-black/60 border border-white/5 overflow-hidden relative min-w-[40px] sm:min-w-[60px]"
                title={`${pathData.overallProgressPercentage}%`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 shadow-[0_0_12px_rgba(244,63,94,0.9)] transition-all duration-500"
                  style={{ width: `${Math.max(progressWidth, hasStarted ? 5 : 0)}%` }}
                />
              </div>

              {/* Glass Star Points Box (matching template) */}
              <div
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/5 border border-white/10 text-white text-[11px] sm:text-xs font-semibold shrink-0 backdrop-blur-md"
                title={`${pathData.totalPoints || 240} total points`}
              >
                <Star className="w-3 sm:w-3.5 h-3 sm:h-3.5 fill-[#FBBC04] text-[#FBBC04] drop-shadow-[0_0_4px_rgba(251,188,4,0.8)]" />
                <span className="font-semibold text-white">{pathData.totalPoints || 240}</span>
              </div>
            </div>
          </div>

          {/* Bottom-right 4-pointed Sparkle Star matching template */}
          <div className="hidden sm:block absolute -bottom-3 right-6 text-slate-300 opacity-90 select-none pointer-events-none">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-slate-300 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]">
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
          </div>

          {/* Floating Outlined Contents Dropdown under the left edge of hero card */}
          <div className="pt-3 sm:pt-5 relative z-20 w-full sm:w-auto inline-block">
            <div className="relative inline-flex items-center w-full sm:w-auto">
              <span className="absolute -top-2.5 left-4 px-1.5 bg-[#F8FAFD] text-[11px] font-normal text-[#5F6368] leading-none pointer-events-none z-10">
                Contents
              </span>
              <select
                value={selectedContentsSlug}
                onChange={(e) => handleContentsChange(e.target.value)}
                aria-label="Path contents"
                className="w-full sm:w-auto min-w-0 sm:min-w-[290px] max-w-full appearance-none bg-transparent border border-[#747775] rounded-full px-4 sm:px-5 py-2 sm:py-2.5 pr-10 text-xs sm:text-sm font-normal text-[#1F1F1F] focus:outline-none focus:border-[#004A77] cursor-pointer"
              >
                <option value="overview">Overview</option>
                {pathData.courses.map((c, idx) => (
                  <option key={c.id} value={c.slug || c.id}>
                    {idx + 1}. {c.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#444746] absolute right-4 pointer-events-none" />
            </div>
          </div>
        </section>

        {/* Path Description */}
        <p className="text-xs sm:text-sm text-[#3C4043] leading-relaxed max-w-4xl pt-1">
          {pathData.overview || pathData.description}
        </p>

        {/* Toolbar Row: Send feedback + Segmented Grid / List + Admin "+ Add Course" Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#5F6368]">
            {pathData.totalCourses} Course{pathData.totalCourses === 1 ? '' : 's'} •{' '}
            {pathData.completedActivities}/{pathData.totalActivities} activities complete
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-start sm:justify-end">
            {/* Direct "+ Add Course" Button in Toolbar for Admin */}
            {showAdminControls && (
              <button
                type="button"
                onClick={() => {
                  setAddCourseModalOpen(true);
                  loadAvailableCourses();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Course</span>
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

            {/* Segmented Button: Active Grid (dark blue) / Inactive List (light blue) */}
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

        {/* Courses Grid / List with In-Place Admin Controls */}
        {pathData.courses.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E0E2E5] p-12 text-center text-sm text-[#5F6368] space-y-4">
            <p>No courses have been assigned to this learning path yet.</p>
            {showAdminControls && (
              <button
                onClick={() => {
                  setAddCourseModalOpen(true);
                  loadAvailableCourses();
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#004A77] text-white text-xs font-medium shadow-xs hover:bg-[#003B60] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add First Course to this Path
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pathData.courses.map((course, idx) => (
              <article
                key={course.id}
                onClick={() => handleOpenCourse(course)}
                style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                className="group relative p-[1.5px] bg-gradient-to-br from-purple-500/80 via-fuchsia-500/40 to-cyan-400/70 hover:from-purple-400 hover:via-fuchsia-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer filter drop-shadow-[0_4px_16px_rgba(168,85,247,0.35)] hover:drop-shadow-[0_8px_24px_rgba(192,132,252,0.55)] min-h-[220px]"
              >
                <div
                  style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                  className="relative w-full h-full bg-[#080C18]/95 backdrop-blur-xl bg-gradient-to-b from-[#10172B]/95 via-[#080C18]/98 to-[#04060E]/95 p-6 flex flex-col justify-between transition-colors overflow-hidden"
                >
                  {/* Subtle radial ambient glow on hover */}
                  <div className="absolute -top-12 -left-12 w-36 h-36 bg-purple-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/25 transition-all duration-500" />
                  <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-cyan-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/25 transition-all duration-500" />

                  {/* Cyber-Glassmorphic Beveled Metallic Corner Brackets */}
                  <ChamferCornerBrackets />

                  {/* Admin Management Bar on Course Card - Subtle hover pill */}
                  {showAdminControls && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1 bg-[#090D1A]/95 backdrop-blur-md border border-purple-500/40 rounded-full px-2 py-0.5 shadow-[0_0_8px_rgba(168,85,247,0.3)] opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenEditCourse(course)}
                        className="p-1 text-slate-300 hover:text-purple-300 transition-colors cursor-pointer"
                        title="Edit Course"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCourse(course.id, course.title)}
                        className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Remove course from this path"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1138]/80 border border-purple-500/50 text-purple-200 text-xs font-medium shadow-[0_0_10px_rgba(168,85,247,0.25)] backdrop-blur-md w-fit">
                        <FourPetalGlyph className="w-3.5 h-3.5 text-purple-300" />
                        <span>Modules</span>
                      </span>

                      {course.badgeClaimed && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#06291C]/80 border border-emerald-500/50 text-emerald-300 text-[11px] font-medium shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                          Earned ✓
                        </span>
                      )}
                    </div>

                    <h3 className="text-[19px] sm:text-[20px] font-semibold text-white group-hover:text-purple-200 transition-colors leading-snug line-clamp-2 mt-2 tracking-tight">
                      {course.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-300/80 leading-relaxed line-clamp-3 mt-1.5 font-normal">
                      {course.shortDescription || course.description}
                    </p>
                  </div>

                  {/* Bottom Progress Row matching Cyber-Glassmorphic HUD */}
                  <div className="pt-6 mt-auto">
                    {course.badgeClaimed || (course.progressPercentage ?? 0) >= 100 ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-full bg-slate-900/90 border border-emerald-500/40 h-2 rounded-full overflow-hidden flex-1 p-[1px]">
                            <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full w-full shadow-[0_0_10px_rgba(16,185,129,0.7)]" />
                          </div>
                          <span className="text-xs sm:text-sm font-mono font-semibold text-emerald-400 shrink-0">
                            100%
                          </span>
                        </div>
                        <div
                          className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 flex items-center justify-center shadow-[0_0_14px_rgba(16,185,129,0.6)] shrink-0 transition-transform transform hover:scale-110"
                          title="Course Completed ✓"
                        >
                          <Check className="w-5 h-5 stroke-[3]" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-slate-900/90 border border-purple-500/30 h-2 rounded-full overflow-hidden flex-1 p-[1px]">
                          <div
                            className="bg-gradient-to-r from-purple-500 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(168,85,247,0.6)]"
                            style={{ width: `${Math.max(0, Math.min(100, course.progressPercentage || 0))}%` }}
                          />
                        </div>
                        <span className="text-xs sm:text-sm font-mono font-medium text-purple-300 shrink-0">
                          {course.progressPercentage || 0}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {/* Dashed "+ Add Course" Card for Admin */}
            {showAdminControls && (
              <button
                type="button"
                onClick={() => {
                  setAddCourseModalOpen(true);
                  loadAvailableCourses();
                }}
                style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                className="min-h-[220px] p-[1.5px] bg-gradient-to-br from-purple-500/40 via-purple-500/10 to-cyan-500/40 hover:from-purple-400 hover:to-cyan-300 transition-all duration-300 cursor-pointer group filter drop-shadow-[0_2px_10px_rgba(168,85,247,0.2)]"
              >
                <div
                  style={{ clipPath: CHAMFER_OCTAGON_CLIP }}
                  className="w-full h-full bg-[#080C18]/80 hover:bg-[#0E1528]/90 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center space-y-3 transition-all border border-dashed border-purple-500/40 group-hover:border-purple-400"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-300 group-hover:bg-purple-600 group-hover:text-white group-hover:shadow-[0_0_14px_rgba(168,85,247,0.6)] flex items-center justify-center transition-all">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div className="font-semibold text-sm text-purple-200 group-hover:text-white">Add Course to Path</div>
                  <p className="text-xs text-slate-400 max-w-[200px]">Create a new course or attach an existing one to this path</p>
                </div>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {pathData.courses.map((course, idx) => (
              <article
                key={course.id}
                onClick={() => handleOpenCourse(course)}
                className="group relative cursor-pointer bg-white rounded-[20px] border border-[#E0E2E5] p-5 hover:shadow-md hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EDF2FA] text-[#1F1F1F] font-normal">
                      <FourPetalGlyph className="w-2.5 h-2.5" />
                      Modules
                    </span>
                    <span className="text-[#5F6368]">• {course.duration}</span>
                    <span className="text-[#5F6368]">
                      • {course.totalActivitiesCount} activities
                    </span>
                    {course.badgeClaimed || (course.progressPercentage ?? 0) >= 100 ? (
                      <span className="text-emerald-700 font-medium">• 100% Completed</span>
                    ) : (
                      <span className="text-[#0B57D0] font-medium">• {course.progressPercentage || 0}% Complete</span>
                    )}
                  </div>
                  <h3 className="font-medium text-base text-[#1F1F1F] group-hover:text-[#004A77] truncate">
                    {course.title}
                  </h3>
                  <p className="text-xs text-[#5F6368] line-clamp-1">
                    {course.shortDescription || course.description}
                  </p>
                  {/* Progress bar in list view */}
                  <div className="flex items-center gap-2.5 pt-1 max-w-xs">
                    <div className="w-full bg-[#D3E3FD]/60 h-1.5 rounded-full overflow-hidden flex-1">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          (course.progressPercentage ?? 0) >= 100 ? 'bg-[#188038]' : 'bg-[#0B57D0]'
                        }`}
                        style={{ width: `${Math.max(0, Math.min(100, course.progressPercentage || 0))}%` }}
                      />
                    </div>
                    <span className="text-xs font-normal text-[#1F1F1F]">
                      {course.progressPercentage || 0}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {showAdminControls && (
                    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCourse(course)}
                        className="p-1.5 text-slate-500 hover:text-[#004A77] transition-colors cursor-pointer"
                        title="Edit Course"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveCourse(course.id, course.title)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Remove from path"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {course.badgeClaimed || (course.progressPercentage ?? 0) >= 100 ? (
                    <span
                      className="w-9 h-9 rounded-full bg-[#188038] text-white flex items-center justify-center shadow-xs transition-transform transform hover:scale-105"
                      title="Course Completed ✓"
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
                onClick={() => {
                  setAddCourseModalOpen(true);
                  loadAvailableCourses();
                }}
                className="w-full py-4 rounded-[20px] border-2 border-dashed border-[#004A77]/40 hover:border-[#004A77] bg-white/60 hover:bg-[#DCEEFF]/30 flex items-center justify-center gap-2 text-xs font-medium text-[#001D35] transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Course to this Path</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── MODAL 1: EDIT LEARNING PATH (ADMIN ONLY) ── */}
      {editPathModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#172B4D]">Edit Learning Path</h3>
                <p className="text-xs text-slate-500">Update path metadata, cover image, and publication status</p>
              </div>
              <button
                onClick={() => setEditPathModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePath} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Path Title *</label>
                <input
                  type="text"
                  required
                  value={pathForm.title}
                  onChange={(e) => setPathForm({ ...pathForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Overview / Description</label>
                <textarea
                  rows={3}
                  value={pathForm.description}
                  onChange={(e) => setPathForm({ ...pathForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Managed By</label>
                  <input
                    type="text"
                    value={pathForm.managedBy}
                    onChange={(e) => setPathForm({ ...pathForm, managedBy: e.target.value })}
                    placeholder="e.g. Google Cloud, INGAGE EDUTECH"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Difficulty Level</label>
                  <select
                    value={pathForm.level}
                    onChange={(e) => setPathForm({ ...pathForm, level: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77] bg-white cursor-pointer"
                  >
                    <option value="Introductory">Introductory</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              {/* Cover Image Upload (Cloudinary) */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Cover Image</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? 'Uploading to Cloudinary...' : 'Upload Cover Image'}</span>
                  </button>
                  {pathForm.coverImage && (
                    <img
                      src={pathForm.coverImage}
                      alt="Cover"
                      className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Learning Objectives (1 per line)</label>
                <textarea
                  rows={3}
                  value={pathForm.objectivesText}
                  onChange={(e) => setPathForm({ ...pathForm, objectivesText: e.target.value })}
                  placeholder="Master core programming syntax&#10;Build hands-on algorithmic projects"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pathForm.published}
                    onChange={(e) => setPathForm({ ...pathForm, published: e.target.checked })}
                    className="w-4 h-4 accent-[#004A77] rounded"
                  />
                  <span className="font-semibold text-slate-800">Publish immediately</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditPathModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPath}
                    className="px-5 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {savingPath ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: ADD COURSE TO PATH (ADMIN ONLY) ── */}
      {addCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#172B4D]">Add Course to "{pathData.title}"</h3>
                <p className="text-xs text-slate-500">Create a brand-new course or attach an existing course</p>
              </div>
              <button
                onClick={() => setAddCourseModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Tab */}
            <div className="flex rounded-full bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setAddCourseTab('create')}
                className={`flex-1 py-1.5 rounded-full transition-all cursor-pointer ${
                  addCourseTab === 'create' ? 'bg-white text-[#004A77] shadow-xs' : 'text-slate-600'
                }`}
              >
                Create New Course
              </button>
              <button
                type="button"
                onClick={() => setAddCourseTab('attach')}
                className={`flex-1 py-1.5 rounded-full transition-all cursor-pointer ${
                  addCourseTab === 'attach' ? 'bg-white text-[#004A77] shadow-xs' : 'text-slate-600'
                }`}
              >
                Attach Existing Course ({allAvailableCourses.length})
              </button>
            </div>

            {addCourseTab === 'create' ? (
              <form onSubmit={handleCreateCourse} className="space-y-4 text-xs sm:text-sm">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Course Title *</label>
                  <input
                    type="text"
                    required
                    value={newCourseForm.title}
                    onChange={(e) => setNewCourseForm({ ...newCourseForm, title: e.target.value })}
                    placeholder="e.g. Introduction to Object-Oriented Programming"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={newCourseForm.description}
                    onChange={(e) => setNewCourseForm({ ...newCourseForm, description: e.target.value })}
                    placeholder="Comprehensive hands-on course covering core foundations..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Duration</label>
                    <input
                      type="text"
                      value={newCourseForm.duration}
                      onChange={(e) => setNewCourseForm({ ...newCourseForm, duration: e.target.value })}
                      placeholder="30 minutes"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Level</label>
                    <select
                      value={newCourseForm.level}
                      onChange={(e) => setNewCourseForm({ ...newCourseForm, level: e.target.value })}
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
                      value={newCourseForm.points}
                      onChange={(e) => setNewCourseForm({ ...newCourseForm, points: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                    />
                  </div>
                </div>

                {/* Course Thumbnail Upload */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">Thumbnail Image</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      ref={thumbnailInputRef}
                      onChange={handleThumbnailUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingThumbnail}
                      onClick={() => thumbnailInputRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingThumbnail ? 'Uploading...' : 'Upload Thumbnail'}</span>
                    </button>
                    {newCourseForm.thumbnail && (
                      <img
                        src={newCourseForm.thumbnail}
                        alt="Thumbnail"
                        className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAddCourseModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingCourse}
                    className="px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {creatingCourse ? 'Creating...' : 'Create Course & Add'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {loadingCoursesList ? (
                  <p className="text-center py-6 text-xs text-slate-500">Loading system courses...</p>
                ) : allAvailableCourses.length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-500">No other courses found in the database.</p>
                ) : (
                  allAvailableCourses.map((c) => {
                    const alreadyInPath = pathData.courses.some((pc) => pc.id === c.id);
                    return (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <h4 className="font-semibold text-slate-900 truncate">{c.title}</h4>
                          <p className="text-slate-500 text-[11px]">{c.duration || '30m'} • {c.level || 'Introductory'}</p>
                        </div>
                        {alreadyInPath ? (
                          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold shrink-0">
                            Already Added ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAttachExistingCourse(c.id)}
                            className="px-3.5 py-1.5 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold shrink-0 transition-colors cursor-pointer"
                          >
                            + Add to Path
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL 3: EDIT COURSE (ADMIN ONLY) ── */}
      {editCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h3 className="text-lg font-semibold text-[#172B4D]">Edit Course</h3>
                <p className="text-xs text-slate-500">Update course metadata, pricing, duration, and status</p>
              </div>
              <button
                onClick={() => setEditCourseModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCourse} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Course Title *</label>
                <input
                  type="text"
                  required
                  value={editCourseForm.title}
                  onChange={(e) => setEditCourseForm({ ...editCourseForm, title: e.target.value })}
                  placeholder="e.g. Introduction to Object-Oriented Programming"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={editCourseForm.description}
                  onChange={(e) => setEditCourseForm({ ...editCourseForm, description: e.target.value })}
                  placeholder="Course description and outcomes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Duration</label>
                  <input
                    type="text"
                    value={editCourseForm.duration}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, duration: e.target.value })}
                    placeholder="30 minutes"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Level</label>
                  <select
                    value={editCourseForm.level}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, level: e.target.value })}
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
                    value={editCourseForm.points}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, points: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Instructor Name</label>
                  <input
                    type="text"
                    value={editCourseForm.instructorName}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, instructorName: e.target.value })}
                    placeholder="Faculty Name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Price (₹, 0 for free)</label>
                  <input
                    type="number"
                    value={editCourseForm.price}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-[#004A77]"
                  />
                </div>
              </div>

              {/* Course Thumbnail Upload */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Thumbnail Image</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    ref={editThumbnailInputRef}
                    onChange={handleEditThumbnailUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingEditThumbnail}
                    onClick={() => editThumbnailInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingEditThumbnail ? 'Uploading...' : 'Change Thumbnail'}</span>
                  </button>
                  {editCourseForm.thumbnail && (
                    <img
                      src={editCourseForm.thumbnail}
                      alt="Thumbnail"
                      className="w-12 h-10 object-cover rounded-lg border border-slate-200"
                    />
                  )}
                </div>
              </div>

              {/* Publish Checkbox */}
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editCourseForm.published}
                    onChange={(e) => setEditCourseForm({ ...editCourseForm, published: e.target.checked })}
                    className="w-4 h-4 accent-[#004A77] rounded"
                  />
                  <span className="font-semibold text-slate-800">Published (visible to students)</span>
                </label>

                {editingCourseId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditCourseModalOpen(false);
                      onNavigate(`/admin/learning-paths/studio?course=${editingCourseId}`);
                    }}
                    className="text-xs text-[#004A77] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Full Studio Editor
                  </button>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditCourseModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditCourse}
                  className="px-6 py-2 rounded-full bg-[#004A77] hover:bg-[#003B60] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {savingEditCourse ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningPathPage;
