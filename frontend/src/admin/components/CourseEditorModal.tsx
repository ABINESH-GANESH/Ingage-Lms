import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  Check,
  Eye,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Plus,
  TrendingUp,
  Sparkles,
  Layers,
  ArrowRight,
  Shield,
  Palette,
  Laptop,
  BarChart3,
  Database,
  Briefcase
} from 'lucide-react';
import { CourseCardData, JobRoleCourseCard, getRoleCardIcon } from '../../components/JobRoleCourseCard';
import { updateAdminCourse, createAdminCourse, uploadCourseImageApi } from '../../api/adminApi';
import { getAccessibleImageUrl } from '../../api/authApi';
import { notifyLearningUpdated } from '../../api/learningWorkflowApi';
import {
  fetchExploreLearningDomains,
  subscribeDomainFlowUpdated,
} from '../../api/domainFlowApi';

interface CourseEditorModalProps {
  isOpen: boolean;
  course: CourseCardData | null;
  onClose: () => void;
  onSaveSuccess: (updatedCourse: CourseCardData) => void;
  onDelete?: (courseId: string | number) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const CourseEditorModal: React.FC<CourseEditorModalProps> = ({
  isOpen,
  course,
  onClose,
  onSaveSuccess,
  onDelete,
  onShowToast,
}) => {
  // Form State
  const [formData, setFormData] = useState<CourseCardData>({
    id: '',
    title: '',
    slug: '',
    description: '',
    shortDescription: '',
    category: 'Career Compass Pathway',
    level: 'Intermediate',
    difficultyLevel: 'Intermediate',
    duration: '6 months',
    durationMonths: 6,
    imageUrl: '',
    thumbnail: '',
    imagePublicId: '',
    iconName: 'Laptop',
    icon: 'Laptop',
    minimumSalary: 600000,
    maximumSalary: 1200000,
    jobOpenings: 15,
    placementRate: '85%',
    jobOpportunitiesText: '',
    moduleCount: 10,
    trending: false,
    price: 0,
    offerPrice: 0,
    status: 'PUBLISHED',
    learningOutcomes: [],
    skills: [],
    projects: [] as Array<{
      id?: number | string;
      title: string;
      description: string;
      difficulty: string;
      technologies: string;
      projectUrl?: string;
      displayOrder?: number;
    }>,
  });

  // Image upload & replacement state
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Outcome & Skill inputs
  const [newOutcome, setNewOutcome] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newProject, setNewProject] = useState({
    title: '',
    difficulty: 'Intermediate',
    technologies: '',
    projectUrl: '',
    description: '',
  });

  // UI state
  const [saving, setSaving] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [activeTab, setActiveTab] = useState<'basic' | 'image' | 'metrics' | 'pricing'>('basic');
  const [isDirty, setIsDirty] = useState(false);
  const [availableDomains, setAvailableDomains] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadDomains = () => {
      fetchExploreLearningDomains()
        .then((domains) => {
          if (!active) return;
          setAvailableDomains(domains);
          if (!course?.id && domains.length > 0) {
            setFormData((prev) =>
              domains.some((d) => d.toLowerCase() === String(prev.category || '').trim().toLowerCase())
                ? prev
                : { ...prev, category: domains[0] }
            );
          }
        })
        .catch(() => {});
    };

    loadDomains();
    const unsub = subscribeDomainFlowUpdated(loadDomains);
    return () => {
      active = false;
      unsub();
    };
  }, [isOpen, course?.id]);

  useEffect(() => {
    if (course) {
      setFormData({
        ...course,
        title: course.title || '',
        slug: course.slug || '',
        description: course.description || '',
        shortDescription: course.shortDescription || course.description || '',
        category: course.category || 'Career Compass Pathway',
        level: course.level || course.difficultyLevel || 'Intermediate',
        difficultyLevel: course.difficultyLevel || course.level || 'Intermediate',
        duration: course.duration || (course.durationMonths ? `${course.durationMonths} months` : '6 months'),
        durationMonths: course.durationMonths || 6,
        imageUrl: course.imageUrl || course.thumbnail || '',
        thumbnail: course.thumbnail || course.imageUrl || '',
        imagePublicId: course.imagePublicId || '',
        iconName: course.iconName || course.icon || 'Laptop',
        icon: course.icon || course.iconName || 'Laptop',
        minimumSalary: course.minimumSalary || course.salaryMin || (course.salary?.min) || 600000,
        maximumSalary: course.maximumSalary || course.salaryMax || (course.salary?.max) || 1200000,
        jobOpenings: typeof course.jobOpenings === 'number' ? course.jobOpenings : (parseInt(String(course.jobOpenings), 10) || 15),
        placementRate: String((course as any).placementRate || '85%'),
        jobOpportunitiesText: Array.isArray((course as any).jobOpportunities)
          ? (course as any).jobOpportunities
              .map((o: any) => (typeof o === 'string' ? o : o?.title || ''))
              .filter(Boolean)
              .join(', ')
          : '',
        moduleCount: course.moduleCount || course.modulesCount || course.totalLessons || 10,
        trending: Boolean(course.trending || course.popular),
        price: course.price || 0,
        offerPrice: course.offerPrice || course.discountPrice || 0,
        status: course.status || (course.published ? 'PUBLISHED' : 'DRAFT'),
        learningOutcomes:
          course.learningOutcomes && course.learningOutcomes.length > 0
            ? [...course.learningOutcomes]
            : Array.isArray((course as any).responsibilities)
              ? (course as any).responsibilities
                  .map((r: any) => (typeof r === 'string' ? r : r?.responsibility || ''))
                  .filter(Boolean)
              : [],
        skills: Array.isArray(course.skills)
          ? course.skills
              .map((s: any) => (typeof s === 'string' ? s : s?.skillName || s?.name || ''))
              .filter(Boolean)
          : [],
        projects: Array.isArray((course as any).projects)
          ? (course as any).projects.map((p: any, idx: number) => ({
              id: p.id || idx + 1,
              title: p.title || '',
              description: p.description || '',
              difficulty: p.difficulty || 'Intermediate',
              technologies: p.technologies || '',
              projectUrl: p.projectUrl || p.url || '',
              displayOrder: p.displayOrder || idx + 1,
            }))
          : [],
      });
      setImagePreviewUrl(course.imageUrl || course.thumbnail || '');
      setSelectedImageFile(null);
      setIsDirty(false);
      setShowLivePreview(false);
    }
  }, [course, isOpen]);

  if (!isOpen || !course) return null;

  // Handle image selection
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      if (onShowToast) onShowToast('Image size exceeds 5MB limit. Please choose a smaller image.', 'error');
      return;
    }

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      if (onShowToast) onShowToast('Invalid image format. Supported formats: JPG, PNG, WEBP, GIF.', 'error');
      return;
    }

    setSelectedImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreviewUrl(objectUrl);
    setIsDirty(true);
  };

  // Add learning outcome
  const handleAddOutcome = () => {
    if (!newOutcome.trim()) return;
    setFormData((prev) => ({
      ...prev,
      learningOutcomes: [...(prev.learningOutcomes || []), newOutcome.trim()],
    }));
    setNewOutcome('');
    setIsDirty(true);
  };

  // Remove outcome
  const handleRemoveOutcome = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      learningOutcomes: (prev.learningOutcomes || []).filter((_, i) => i !== index),
    }));
    setIsDirty(true);
  };

  // Add skill
  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    setFormData((prev) => ({
      ...prev,
      skills: [...(prev.skills || []), newSkill.trim()],
    }));
    setNewSkill('');
    setIsDirty(true);
  };

  // Remove skill
  const handleRemoveSkill = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      skills: (prev.skills || []).filter((_, i) => i !== index),
    }));
    setIsDirty(true);
  };

  const handleAddProject = () => {
    if (!newProject.title.trim()) return;
    setFormData((prev: any) => ({
      ...prev,
      projects: [
        ...(prev.projects || []),
        {
          id: Date.now(),
          title: newProject.title.trim(),
          difficulty: newProject.difficulty,
          technologies: newProject.technologies.trim(),
          projectUrl: newProject.projectUrl.trim(),
          description: newProject.description.trim(),
          displayOrder: (prev.projects?.length || 0) + 1,
        },
      ],
    }));
    setNewProject({
      title: '',
      difficulty: 'Intermediate',
      technologies: '',
      projectUrl: '',
      description: '',
    });
    setIsDirty(true);
  };

  const handleRemoveProject = (index: number) => {
    setFormData((prev: any) => ({
      ...prev,
      projects: (prev.projects || []).filter((_: any, i: number) => i !== index),
    }));
    setIsDirty(true);
  };

  // Handle Save (Draft or Published)
  const handleSave = async (targetStatus: 'PUBLISHED' | 'DRAFT' | 'UNPUBLISHED') => {
    if (!formData.title.trim()) {
      if (onShowToast) onShowToast('Course title is required.', 'error');
      setActiveTab('basic');
      return;
    }

    try {
      setSaving(true);
      let uploadedImageUrl = formData.imageUrl;
      let uploadedPublicId = formData.imagePublicId;

      // 1. If replacement image was selected, upload to Cloudinary first
      if (selectedImageFile) {
        setUploadingImage(true);
        try {
          const uploadRes = await uploadCourseImageApi(selectedImageFile);
          if (uploadRes && (uploadRes.secure_url || uploadRes.url)) {
            uploadedImageUrl = uploadRes.secure_url || uploadRes.url;
            uploadedPublicId = uploadRes.public_id || '';
          }
        } catch (uploadErr) {
          console.error('Image upload failed:', uploadErr);
          if (onShowToast) {
            onShowToast('Image upload failed. Retaining current course image.', 'error');
          }
        } finally {
          setUploadingImage(false);
        }
      }

      // Generate safe slug if not provided
      const safeSlug =
        formData.slug?.trim() ||
        formData.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      // 2. Prepare payload
      const payload: Record<string, any> = {
        title: formData.title.trim(),
        slug: safeSlug,
        description: formData.description.trim(),
        shortDescription: formData.shortDescription?.trim() || formData.description.slice(0, 160).trim(),
        category: formData.category,
        categoryName: formData.category,
        level: formData.level,
        difficultyLevel: formData.level,
        duration: formData.duration,
        durationMonths: Number(formData.durationMonths) || 6,
        imageUrl: uploadedImageUrl,
        thumbnail: uploadedImageUrl,
        imagePublicId: uploadedPublicId,
        icon: formData.iconName,
        iconName: formData.iconName,
        minimumSalary: Number(formData.minimumSalary) || 600000,
        maximumSalary: Number(formData.maximumSalary) || 1200000,
        salaryMin: Number(formData.minimumSalary) || 600000,
        salaryMax: Number(formData.maximumSalary) || 1200000,
        jobOpenings: Number(formData.jobOpenings) || 15,
        placementRate: String((formData as any).placementRate || '85%').trim() || '85%',
        jobOpportunities: String((formData as any).jobOpportunitiesText || '')
          .split(/[,\n]+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((title, idx) => ({ id: idx + 1, title, displayOrder: idx + 1 })),
        moduleCount: Number(formData.moduleCount) || 10,
        modulesCount: Number(formData.moduleCount) || 10,
        price: Number(formData.price) || 0,
        offerPrice: Number(formData.offerPrice) || 0,
        discountPrice: Number(formData.offerPrice) || 0,
        trending: Boolean(formData.trending),
        popular: Boolean(formData.trending),
        learningOutcomes: formData.learningOutcomes || [],
        responsibilities: (formData.learningOutcomes || []).map((text, idx) => ({
          id: idx + 1,
          responsibility: text,
          displayOrder: idx + 1,
        })),
        skills: formData.skills || [],
        projects: ((formData as any).projects || []).map((p: any, idx: number) => ({
          id: p.id || idx + 1,
          title: p.title,
          description: p.description,
          difficulty: p.difficulty || 'Intermediate',
          technologies: p.technologies || '',
          projectUrl: p.projectUrl || '',
          displayOrder: idx + 1,
        })),
        status: targetStatus,
        published: targetStatus === 'PUBLISHED',
      };

      // 3. Save to database via Admin API (Create new if no ID, else Update existing)
      const courseId = course.id || course._id || course.slug || formData.id;
      const isNewCourse = !courseId || String(courseId).trim() === '';

      let res;
      if (isNewCourse) {
        res = await createAdminCourse(payload);
      } else {
        payload.id = courseId;
        payload._id = courseId;
        res = await updateAdminCourse(courseId, payload);
      }

      if (res && res.success) {
        const updated = res.course || res.data || { ...formData, ...payload, id: res.id || courseId || safeSlug };
        // Broadcast sync event so student portal updates live
        notifyLearningUpdated();
        try {
          window.dispatchEvent(new CustomEvent('ingage_course_published', { detail: updated }));
          window.dispatchEvent(new CustomEvent('ingage_career_sync', { detail: updated }));
          window.dispatchEvent(new CustomEvent('ingage_curriculum_sync', { detail: updated }));
          localStorage.setItem('ingage_course_sync', String(Date.now()));
          localStorage.setItem('ingage_curriculum_sync', String(Date.now()));
        } catch {
          // ignore
        }

        if (onShowToast) {
          if (isNewCourse) {
            onShowToast(
              targetStatus === 'PUBLISHED'
                ? 'Course created and published! Live on Student Portal.'
                : 'Course created as Draft.',
              'success'
            );
          } else {
            if (targetStatus === 'PUBLISHED') {
              onShowToast('Course published successfully! Changes are live in the Student Portal.', 'success');
            } else if (targetStatus === 'DRAFT') {
              onShowToast('Course saved as Draft. Hidden from Student Portal.', 'info');
            } else {
              onShowToast('Course saved as Unpublished.', 'info');
            }
          }
        }

        onSaveSuccess(updated);
        onClose();
      } else {
        if (onShowToast) onShowToast(res?.message || 'Failed to save course.', 'error');
      }
    } catch (err: any) {
      console.error('Save failed:', err);
      const msg = err?.response?.data?.message || 'Failed to save course changes.';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleModalClose = () => {
    if (isDirty) {
      if (!window.confirm('You have unsaved changes. Discard and exit?')) return;
    }
    onClose();
  };

  // Preview data representing how card appears right now with edits
  const previewCourseData: CourseCardData = {
    ...formData,
    imageUrl: imagePreviewUrl || formData.imageUrl,
    thumbnail: imagePreviewUrl || formData.thumbnail,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-4xl w-full my-auto shadow-2xl border border-gray-100 flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-6 flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-lime-500/20 border border-lime-400/40 text-lime-400 flex items-center justify-center shrink-0">
              {getRoleCardIcon(formData.iconName)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-bold text-white tracking-tight truncate">
                  Edit Course Content
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    formData.status === 'PUBLISHED'
                      ? 'bg-emerald-500 text-white'
                      : formData.status === 'DRAFT'
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-700 text-gray-200'
                  }`}
                >
                  {formData.status}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate max-w-[180px] sm:max-w-md">
                Manage basic details, Cloudinary thumbnail, career metrics, and publish status.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowLivePreview(!showLivePreview)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                showLivePreview
                  ? 'bg-lime-500 text-slate-950 border-lime-400'
                  : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
              }`}
              title="Preview how students see this card"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{showLivePreview ? 'Hide Preview' : 'Live Preview'}</span>
            </button>

            <button
              type="button"
              onClick={handleModalClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Card Preview Overlay (Image & Card Preview) */}
        {showLivePreview && (
          <div className="bg-slate-50 border-b border-gray-200 p-4 sm:p-6 shrink-0 transition-all animate-in slide-in-from-top-2">
            <div className="max-w-md mx-auto">
              <div className="text-center mb-2">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center justify-center gap-1">
                  <Sparkles className="w-3 h-3 text-lime-600" />
                  <span>Student Portal Card Preview</span>
                </span>
              </div>
              {/* Renders the EXACT same card component students see */}
              <div className="pointer-events-none transform scale-95 sm:scale-100 origin-top">
                <JobRoleCourseCard course={previewCourseData} isAdmin={false} />
              </div>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="bg-gray-50 border-b border-gray-200 px-6 py-2 flex items-center gap-2 overflow-x-auto shrink-0 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('basic')}
            className={`px-3 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'basic' ? 'bg-white text-lime-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            1. Basic Information
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('image')}
            className={`px-3 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'image' ? 'bg-white text-lime-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>2. Course Image & Thumbnail</span>
            {selectedImageFile && <span className="w-2 h-2 rounded-full bg-lime-500" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('metrics')}
            className={`px-3 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'metrics' ? 'bg-white text-lime-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            3. Salary & Job Metrics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`px-3 py-2 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'pricing' ? 'bg-white text-lime-700 shadow-2xs' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            4. Pricing & Learning Outcomes
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: BASIC INFORMATION */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    setIsDirty(true);
                  }}
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                  placeholder="e.g. 3D Modelling"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => {
                      setFormData({ ...formData, slug: e.target.value });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none font-mono text-xs"
                    placeholder="e.g. 3d-modelling"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Course Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      setFormData({ ...formData, category: e.target.value });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none bg-white"
                  >
                    {formData.category &&
                      !availableDomains.some(
                        (d) => d.toLowerCase() === formData.category.trim().toLowerCase()
                      ) && (
                        <option value={formData.category} hidden>
                          {formData.category}
                        </option>
                      )}
                    {availableDomains.length > 0 ? (
                      availableDomains.map((domainOption) => (
                        <option key={domainOption} value={domainOption}>
                          {domainOption}
                        </option>
                      ))
                    ) : (
                      <option value={formData.category || ''} disabled>
                        Loading domains...
                      </option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={formData.level}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        level: e.target.value,
                        difficultyLevel: e.target.value,
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Beginner to Advanced">Beginner to Advanced</option>
                    <option value="All Levels">All Levels</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={formData.duration}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = val.match(/(\d+)/);
                      setFormData({
                        ...formData,
                        duration: val,
                        durationMonths: match ? parseInt(match[1], 10) : formData.durationMonths,
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="e.g. 6 months or 4 Weeks"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Course Description (Displays on Card) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    setIsDirty(true);
                  }}
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none leading-relaxed"
                  placeholder="3D Modeling using Terran LIDAR System..."
                />
              </div>
            </div>
          )}

          {/* TAB 2: COURSE IMAGE MANAGEMENT (CLOUDINARY) */}
          {activeTab === 'image' && (
            <div className="space-y-5">
              <div className="bg-lime-50/70 border border-lime-200/80 rounded-2xl p-4 text-xs text-lime-900 leading-relaxed">
                <strong>Cloudinary Image Management:</strong> You can replace the existing course thumbnail. The new image will be uploaded to Cloudinary, and the previous image is safely retained until the update is completed successfully.
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Image Preview */}
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-gray-700">
                    Current Thumbnail Preview
                  </span>
                  <div className="relative h-52 w-full rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 shadow-xs">
                    <img
                      src={
                        imagePreviewUrl
                          ? imagePreviewUrl.startsWith('blob:')
                            ? imagePreviewUrl
                            : getAccessibleImageUrl(imagePreviewUrl)
                          : 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60'
                      }
                      alt="Thumbnail Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[10px] backdrop-blur-xs font-mono">
                      {selectedImageFile ? `Selected: ${selectedImageFile.name}` : 'Current Image'}
                    </div>
                  </div>
                </div>

                {/* Upload & Replace Controls */}
                <div className="space-y-4">
                  <span className="block text-xs font-bold text-gray-700">
                    Replace Course Image
                  </span>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageFileChange}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                  />

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 hover:border-lime-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-gray-50/60 hover:bg-lime-50/30 flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lime-100 text-lime-700 flex items-center justify-center">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-gray-800">
                        Click to select new image
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Supports JPG, PNG, WEBP (Max 5MB)
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Or Paste Image Direct URL
                    </label>
                    <input
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          imageUrl: e.target.value,
                          thumbnail: e.target.value,
                        });
                        setImagePreviewUrl(e.target.value);
                        setSelectedImageFile(null);
                        setIsDirty(true);
                      }}
                      className="w-full p-2.5 border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SALARY & JOB METRICS */}
          {activeTab === 'metrics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Minimum Salary (₹ LPA) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.minimumSalary}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        minimumSalary: Number(e.target.value),
                        salaryMin: Number(e.target.value),
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none font-bold text-lime-700"
                    placeholder="600000"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    e.g. 600000 displays as ₹600000
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Maximum Salary (₹ LPA) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.maximumSalary}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        maximumSalary: Number(e.target.value),
                        salaryMax: Number(e.target.value),
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none font-bold text-lime-700"
                    placeholder="1200000"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    e.g. 1200000 displays as ₹1200000
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Active Job Openings *
                  </label>
                  <input
                    type="number"
                    value={formData.jobOpenings}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        jobOpenings: Number(e.target.value),
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="15"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Displays with a + badge (e.g. 15+)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Total Curriculum Modules
                  </label>
                  <input
                    type="number"
                    value={formData.moduleCount}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        moduleCount: Number(e.target.value),
                        modulesCount: Number(e.target.value),
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Card Category Floating Icon
                  </label>
                  <select
                    value={formData.iconName}
                    onChange={(e) => {
                      setFormData({
                        ...formData,
                        iconName: e.target.value,
                        icon: e.target.value,
                      });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none bg-white"
                  >
                    <option value="Laptop">Laptop (Software & Tech)</option>
                    <option value="Palette">Palette (UI/UX & Design)</option>
                    <option value="Shield">Shield (Cybersecurity)</option>
                    <option value="BarChart3">BarChart3 (Data & Analytics)</option>
                    <option value="Database">Database (Cloud & Backend)</option>
                    <option value="TrendingUp">TrendingUp (Finance & Product)</option>
                    <option value="Briefcase">Briefcase (Management)</option>
                    <option value="Layers">Layers (Full Stack)</option>
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-4">
                  <input
                    type="checkbox"
                    id="trending-checkbox"
                    checked={formData.trending}
                    onChange={(e) => {
                      setFormData({ ...formData, trending: e.target.checked });
                      setIsDirty(true);
                    }}
                    className="w-4 h-4 text-lime-600 rounded border-gray-300 focus:ring-lime-500"
                  />
                  <label
                    htmlFor="trending-checkbox"
                    className="text-xs font-bold text-gray-800 cursor-pointer"
                  >
                    Show Red "Trending" Badge on Top Right
                  </label>
                </div>
              </div>

              {/* Placement Rate & Target Job Roles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Placement Rate
                  </label>
                  <input
                    type="text"
                    value={(formData as any).placementRate || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, placementRate: e.target.value } as any);
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="e.g. 85%"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Target Career Roles (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(formData as any).jobOpportunitiesText || ''}
                    onChange={(e) => {
                      setFormData({ ...formData, jobOpportunitiesText: e.target.value } as any);
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="e.g. Manual Testing, QA Engineer, Automation Tester"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PRICING & LEARNING OUTCOMES */}
          {activeTab === 'pricing' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Regular Price (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => {
                      setFormData({ ...formData, price: Number(e.target.value) });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="0 for Free/Included"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Offer / Discount Price (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.offerPrice}
                    onChange={(e) => {
                      setFormData({ ...formData, offerPrice: Number(e.target.value) });
                      setIsDirty(true);
                    }}
                    className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:border-lime-600 focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Skills tags */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Skills Covered
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="e.g. Lidar Systems, React, Figma..."
                    className="flex-1 p-2.5 border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(formData.skills || []).map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800 text-xs font-medium"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(sIdx)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Learning outcomes */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Key Learning Outcomes
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newOutcome}
                    onChange={(e) => setNewOutcome(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddOutcome();
                      }
                    }}
                    placeholder="e.g. Master LiDAR point cloud segmentation..."
                    className="flex-1 p-2.5 border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddOutcome}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700"
                  >
                    + Add
                  </button>
                </div>
                <ul className="space-y-1.5">
                  {(formData.learningOutcomes || []).map((outcome, oIdx) => (
                    <li
                      key={oIdx}
                      className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-100 text-xs text-gray-700"
                    >
                      <span>{outcome}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveOutcome(oIdx)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Portfolio Projects */}
              <div className="pt-3 border-t border-gray-100">
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Portfolio Projects
                </label>
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 space-y-2.5 mb-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newProject.title}
                      onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                      placeholder="Project title (e.g. E-Commerce QA Suite)"
                      className="sm:col-span-2 p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                    />
                    <select
                      value={newProject.difficulty}
                      onChange={(e) => setNewProject({ ...newProject, difficulty: e.target.value })}
                      className="p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newProject.technologies}
                      onChange={(e) => setNewProject({ ...newProject, technologies: e.target.value })}
                      placeholder="Tech stack (e.g. React, Node, Docker)"
                      className="p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={newProject.projectUrl}
                      onChange={(e) => setNewProject({ ...newProject, projectUrl: e.target.value })}
                      placeholder="Project URL (optional, e.g. https://github.com/...)"
                      className="p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newProject.description}
                      onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                      placeholder="Short 1-line project description..."
                      className="flex-1 p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:border-lime-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddProject}
                      className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 shrink-0"
                    >
                      + Add Project
                    </button>
                  </div>
                </div>

                {((formData as any).projects || []).length > 0 && (
                  <ul className="space-y-1.5">
                    {((formData as any).projects || []).map((proj: any, pIdx: number) => (
                      <li
                        key={proj.id || pIdx}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white border border-gray-200 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-gray-900">{proj.title}</span>
                          <span className="ml-2 text-[11px] font-semibold text-lime-700">
                            {proj.difficulty}
                          </span>
                          {proj.technologies && (
                            <span className="ml-2 text-gray-500">· {proj.technologies}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveProject(pIdx)}
                          className="text-gray-400 hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="bg-gray-50 border-t border-gray-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLivePreview(!showLivePreview)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs font-bold text-gray-700 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showLivePreview ? 'Close Preview' : 'Preview Live Card'}</span>
            </button>

            {(course?.id || formData.id) && onDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const id = course?.id || formData.id || course?._id || formData._id || course?.slug || formData.slug;
                  if (id) onDelete(id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Permanently Delete this Course"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Course</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleModalClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {/* Save as Draft Button */}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('DRAFT')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Clock className="w-3.5 h-3.5 text-amber-700" />
              )}
              <span>Save as Draft</span>
            </button>

            {/* Publish Course Button */}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('PUBLISHED')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>Publish Course to Students</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
