import React, { useState, useEffect, useMemo } from 'react';
import {
  getAdminCourses,
  publishAdminCourse,
  unpublishAdminCourse,
  deleteAdminCourse,
} from '../../api/adminApi';
import { notifyLearningUpdated } from '../../api/learningWorkflowApi';
import {
  BookOpen,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Edit2,
  Eye,
  RefreshCw,
  Layers,
  Sparkles,
  RotateCcw,
  Clock,
  Filter,
  Check,
  UploadCloud,
  EyeOff,
  Briefcase
} from 'lucide-react';
import { CourseCardData, JobRoleCourseCard } from '../../components/JobRoleCourseCard';
import { CourseEditorModal } from '../components/CourseEditorModal';
import { LiveCoursePreviewModal } from '../components/LiveCoursePreviewModal';
import { CourseJobsModal } from '../components/CourseJobsModal';

export interface AdminCoursesPageProps {
  onNavigate: (path: string, param?: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminCoursesPage: React.FC<AdminCoursesPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const [courses, setCourses] = useState<CourseCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT' | 'UNPUBLISHED'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals state
  const [editingCourse, setEditingCourse] = useState<CourseCardData | null>(null);
  const [previewingCourse, setPreviewingCourse] = useState<CourseCardData | null>(null);
  const [courseForJobs, setCourseForJobs] = useState<CourseCardData | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isJobsModalOpen, setIsJobsModalOpen] = useState(false);

  // Fetch courses from admin endpoint
  const fetchCourses = async () => {
    setLoading(true);
    try {
      const data = await getAdminCourses(searchQuery, statusFilter, categoryFilter);
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.courses)
        ? data.courses
        : Array.isArray(data?.data)
        ? data.data
        : [];
      setCourses(list);
    } catch (err) {
      console.error('Failed to load courses', err);
      setCourses([]);
      if (onShowToast) onShowToast('Failed to load courses.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, [searchQuery, statusFilter, categoryFilter]);

  // Listen for background publish sync events
  useEffect(() => {
    const handleSync = () => {
      fetchCourses();
    };
    window.addEventListener('ingage_course_published', handleSync);
    window.addEventListener('ingage_curriculum_updated', handleSync);
    return () => {
      window.removeEventListener('ingage_course_published', handleSync);
      window.removeEventListener('ingage_curriculum_updated', handleSync);
    };
  }, []);

  // Publish course handler
  const handlePublish = async (course: CourseCardData) => {
    const courseId = course.id || course._id || course.slug;
    try {
      const res = await publishAdminCourse(courseId);
      if (res && res.success) {
        if (onShowToast) {
          onShowToast(`"${course.title}" published! It is now live in the Student Portal.`, 'success');
        }
        notifyLearningUpdated();
        fetchCourses();
      } else {
        if (onShowToast) onShowToast(res?.message || 'Failed to publish course.', 'error');
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'Publish validation failed.';
      if (onShowToast) onShowToast(errMsg, 'error');
    }
  };

  // Unpublish course handler
  const handleUnpublish = async (course: CourseCardData) => {
    if (!window.confirm(`Unpublish "${course.title}"? It will be safely removed from Student Portal listings.`)) {
      return;
    }
    const courseId = course.id || course._id || course.slug;
    try {
      const res = await unpublishAdminCourse(courseId);
      if (res && res.success) {
        if (onShowToast) {
          onShowToast(`"${course.title}" unpublished. Removed from Student Portal.`, 'info');
        }
        notifyLearningUpdated();
        fetchCourses();
      } else {
        if (onShowToast) onShowToast(res?.message || 'Failed to unpublish course.', 'error');
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'Failed to unpublish course.';
      if (onShowToast) onShowToast(errMsg, 'error');
    }
  };

  // Toggle publish / unpublish
  const handleTogglePublish = (course: CourseCardData) => {
    const isPublished =
      course.published !== false &&
      course.status !== 'DRAFT' &&
      course.status !== 'UNPUBLISHED' &&
      course.status !== 'ARCHIVED';

    if (isPublished) {
      handleUnpublish(course);
    } else {
      handlePublish(course);
    }
  };

  // Delete course handler
  const handleDeleteCourse = async (course: CourseCardData) => {
    const courseId = course.id || course._id || course.slug;
    const courseTitle = course.title || 'Untitled Course';
    if (
      !window.confirm(
        `Are you sure you want to permanently delete "${courseTitle}"? This will delete all course lessons, checks, and materials.`
      )
    ) {
      return;
    }
    try {
      const res = await deleteAdminCourse(courseId);
      if (res && res.success) {
        if (onShowToast) {
          onShowToast(`"${courseTitle}" has been deleted.`, 'success');
        }
        notifyLearningUpdated();
        fetchCourses();
      } else {
        if (onShowToast) onShowToast(res?.message || 'Failed to delete course.', 'error');
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to delete course.';
      if (onShowToast) onShowToast(errMsg, 'error');
    }
  };

  // Bulk delete draft courses handler
  const handleDeleteAllDrafts = async () => {
    const draftCourses = courses.filter((c) => c.status === 'DRAFT');
    if (draftCourses.length === 0) return;
    if (
      !window.confirm(
        `Are you sure you want to permanently delete all ${draftCourses.length} draft courses? This action cannot be undone.`
      )
    ) {
      return;
    }
    try {
      setLoading(true);
      let count = 0;
      for (const d of draftCourses) {
        const id = d.id || d._id || d.slug;
        try {
          await deleteAdminCourse(id);
          count++;
        } catch (e) {
          console.error('Failed to delete draft:', id, e);
        }
      }
      if (onShowToast) {
        onShowToast(`Deleted ${count} draft course(s).`, 'success');
      }
      notifyLearningUpdated();
      fetchCourses();
    } catch (err: any) {
      if (onShowToast) onShowToast('Failed to delete draft courses.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (course: CourseCardData) => {
    setEditingCourse(course);
    setIsEditorOpen(true);
  };

  // Open Live Preview Modal
  const handleOpenPreview = (course: CourseCardData) => {
    setPreviewingCourse(course);
    setIsPreviewOpen(true);
  };

  // Callback when course is saved in modal
  const handleSaveSuccess = (updated: CourseCardData) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === updated.id || c.slug === updated.slug ? updated : c))
    );
    fetchCourses();
  };

  // Distinct categories for filter dropdown
  const categoriesList = useMemo(() => {
    const cats = new Set<string>();
    courses.forEach((c) => {
      if (c.category) cats.add(c.category);
    });
    return Array.from(cats);
  }, [courses]);

  // Counts for status tabs
  const statusCounts = useMemo(() => {
    const total = courses.length;
    const published = courses.filter(
      (c) =>
        c.published !== false &&
        c.status !== 'DRAFT' &&
        c.status !== 'UNPUBLISHED' &&
        c.status !== 'ARCHIVED'
    ).length;
    const draft = courses.filter((c) => c.status === 'DRAFT').length;
    const unpublished = courses.filter(
      (c) => c.status === 'UNPUBLISHED' || c.published === false
    ).length;
    return { total, published, draft, unpublished };
  }, [courses]);

  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto font-sans">
      {/* 1. Header with Title & Action Controls */}
      <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-7 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-lime-100 text-lime-800 flex items-center justify-center font-bold shadow-2xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
                <span>Course Management & Publishing</span>
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                Admin controls using the exact visual Student Portal course card layout.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={() => onNavigate('/admin/learning-paths')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#172B4D] hover:bg-[#0F1E38] text-white rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Layers className="w-4 h-4 text-blue-300" />
            <span>Learning Path Studio</span>
          </button>

          <button
            onClick={fetchCourses}
            className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-2xl border border-gray-200 transition-colors cursor-pointer shadow-2xs"
            title="Refresh Courses"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-lime-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/admin/course-jobs')}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/90 font-bold text-xs sm:text-sm rounded-2xl transition-all shadow-2xs cursor-pointer active:scale-95"
            title="Manage Course-Related Job Opportunities & Dynamic Milestones"
          >
            <Briefcase className="w-4 h-4 text-indigo-600" />
            <span>Related Jobs & Milestones</span>
          </button>

          <button
            id="admin-create-course-btn"
            onClick={() => {
              // Open modal with empty course template
              setEditingCourse({
                id: '',
                title: '',
                slug: '',
                description: '',
                category: 'Career Compass Pathway',
                level: 'Beginner',
                duration: '6 months',
                durationMonths: 6,
                imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
                thumbnail: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
                minimumSalary: 600000,
                maximumSalary: 1200000,
                jobOpenings: 15,
                moduleCount: 10,
                trending: false,
                status: 'DRAFT',
              });
              setIsEditorOpen(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-lime-600 hover:bg-lime-700 text-white font-bold text-xs sm:text-sm rounded-2xl transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add New Course</span>
          </button>
        </div>
      </div>

      {/* 2. Filter & Search Bar */}
      <div className="p-4 sm:p-5 bg-white border border-gray-200 rounded-3xl shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by course title, slug, or keywords..."
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-lime-500/20 focus:border-lime-600 transition"
              />
            </div>

            {/* Category Filter Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-56 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-lime-500/20 focus:border-lime-600 cursor-pointer transition font-medium"
            >
              <option value="ALL">All Categories ({courses.length})</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter Tabs (ALL, PUBLISHED, DRAFT, UNPUBLISHED) */}
          <div className="flex items-center gap-1 self-start md:self-auto bg-gray-100 p-1 rounded-2xl border border-gray-200/80 shrink-0 text-xs font-bold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-white text-gray-900 shadow-2xs font-extrabold'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All ({statusCounts.total})
            </button>
            <button
              onClick={() => setStatusFilter('PUBLISHED')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'PUBLISHED'
                  ? 'bg-emerald-600 text-white shadow-2xs font-extrabold'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Published ({statusCounts.published})</span>
            </button>
            <button
              onClick={() => setStatusFilter('DRAFT')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'DRAFT'
                  ? 'bg-amber-500 text-white shadow-2xs font-extrabold'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>Drafts ({statusCounts.draft})</span>
            </button>
            <button
              onClick={() => setStatusFilter('UNPUBLISHED')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
                statusFilter === 'UNPUBLISHED'
                  ? 'bg-slate-700 text-white shadow-2xs font-extrabold'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>Unpublished ({statusCounts.unpublished})</span>
            </button>
          </div>
        </div>

        {/* Active Filters Summary */}
        {(searchQuery || categoryFilter !== 'ALL' || statusFilter !== 'ALL') && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 pt-2 border-t border-gray-100">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Showing <strong className="text-gray-900">{courses.length}</strong> matching courses
              </span>
              {statusFilter === 'DRAFT' && courses.length > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllDrafts}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white text-red-600 border border-red-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  title="Delete all draft courses shown"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete All Drafts ({courses.length})</span>
                </button>
              )}
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="text-lime-700 hover:text-lime-800 font-bold flex items-center gap-1 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Course Cards Grid (Matching Student Portal Layout 1:1) */}
      <div>
        {loading && courses.length === 0 ? (
          // Loading Skeleton Matching Student Portal Cards
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs flex flex-col h-[460px] animate-pulse"
              >
                <div className="h-48 bg-gray-200 w-full relative">
                  <div className="absolute bottom-3 left-4 w-11 h-11 rounded-xl bg-white/70" />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="h-5 bg-gray-200 rounded-md w-3/4" />
                    <div className="h-4 bg-gray-200 rounded-md w-full" />
                    <div className="h-4 bg-gray-200 rounded-md w-5/6" />
                    <div className="flex gap-2 pt-2">
                      <div className="h-5 w-20 bg-gray-200 rounded-md" />
                      <div className="h-5 w-20 bg-gray-200 rounded-md" />
                    </div>
                  </div>
                  <div className="pt-4 border-t border-gray-100 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          // Empty State
          <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-lime-50 text-lime-700 flex items-center justify-center mx-auto mb-4 border border-lime-200/80">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">
              No Courses Found
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto mt-1 mb-5">
              No courses match your current search or category filter. Try clearing your filters or create a new course.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          // Responsive 3-Column Grid Matching Student Portal
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {courses.map((course) => (
              <JobRoleCourseCard
                key={course.id || course._id || course.slug}
                course={course}
                isAdmin={true}
                onEdit={handleOpenEdit}
                onPreview={handleOpenPreview}
                onTogglePublish={handleTogglePublish}
                onDelete={handleDeleteCourse}
                onManageJobs={(c) => {
                  setCourseForJobs(c);
                  setIsJobsModalOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* 4. Course Editing Modal */}
      <CourseEditorModal
        isOpen={isEditorOpen}
        course={editingCourse}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingCourse(null);
        }}
        onSaveSuccess={handleSaveSuccess}
        onDelete={(courseId) => {
          setIsEditorOpen(false);
          if (editingCourse) handleDeleteCourse(editingCourse);
        }}
        onShowToast={onShowToast}
      />

      {/* 5. Live Course Preview Modal */}
      <LiveCoursePreviewModal
        isOpen={isPreviewOpen}
        course={previewingCourse}
        onClose={() => {
          setIsPreviewOpen(false);
          setPreviewingCourse(null);
        }}
        onEdit={(c) => {
          setIsPreviewOpen(false);
          handleOpenEdit(c);
        }}
        onNavigateToStudentView={(slug) => {
          setIsPreviewOpen(false);
          onNavigate(`/courses/${slug}/learn`);
        }}
      />

      {/* 6. Course-Specific Job Opportunities Modal */}
      <CourseJobsModal
        isOpen={isJobsModalOpen}
        course={courseForJobs}
        onClose={() => {
          setIsJobsModalOpen(false);
          setCourseForJobs(null);
        }}
        onShowToast={onShowToast}
      />
    </div>
  );
};
