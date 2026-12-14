import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Loader2, Sparkles, TrendingUp, BookOpen, Layers } from 'lucide-react';
import {
  updateAdminCareer,
  createAdminCareer,
  assignCourseToCareer,
  removeCourseFromCareer,
} from '../../api/adminApi';
import {
  DEFAULT_TECHNOLOGY_DOMAINS,
  fetchAllAvailableDomains,
  mergeDomainOptions,
  normalizeCareerDepartments,
} from '../../api/domainFlowApi';
import { MultiDepartmentField } from './MultiDepartmentField';

export interface EditCareerModalProps {
  isOpen: boolean;
  onClose: () => void;
  career: any;
  availableDomains?: string[];
  allCourses?: Array<{
    id: number | string;
    title: string;
    category?: string;
    level?: string;
    price?: number;
    duration?: string;
  }>;
  onSuccess?: (updatedCareer: any) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORY_OPTIONS = [
  'Data & AI',
  'Cloud & DevOps',
  'Cybersecurity',
  'Full Stack Development',
  'Software Architecture',
  'Mobile Development',
  'Design & Creative',
  'Technology',
];

const LEVEL_OPTIONS = [
  'Beginner to Advanced',
  'Beginner',
  'Intermediate',
  'Advanced',
  'All Levels',
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function EditCareerModal({
  isOpen,
  onClose,
  career,
  availableDomains,
  allCourses = [],
  onSuccess,
  onShowToast,
}: EditCareerModalProps) {
  const isEditing = Boolean(career?.id || career?._id || career?.slug);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    category: 'Data & AI',
    departments: [] as string[],
    level: 'Beginner to Advanced',
    duration: '6 Months',
    salaryMin: 600000,
    salaryMax: 1200000,
    jobOpenings: '15+',
    placementRate: '85%',
    jobOpportunitiesText: '',
    description: '',
    featured: false,
    popular: false,
    active: true,
    published: true,
    imageUrl: '',
  });

  const [draftCourses, setDraftCourses] = useState<any[]>([]);
  const [isCoursePickerOpen, setIsCoursePickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fetchedDomains, setFetchedDomains] = useState<string[]>([]);

  // Load live Technology Domains from Domain Flow config, Careers, and Categories
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchAllAvailableDomains()
      .then((domains) => {
        if (active) setFetchedDomains(domains);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  const domainDropdownOptions = useMemo(
    () =>
      mergeDomainOptions(
        availableDomains,
        fetchedDomains,
        CATEGORY_OPTIONS,
        DEFAULT_TECHNOLOGY_DOMAINS,
        [form.category]
      ),
    [availableDomains, fetchedDomains, form.category]
  );

  // Initialize or re-populate when career changes or modal opens
  useEffect(() => {
    if (career) {
      setForm({
        title: career.title || '',
        slug: career.slug || '',
        category: career.category || 'Data & AI',
        departments: normalizeCareerDepartments(career.department, career.departments),
        level: career.level || 'Beginner to Advanced',
        duration: career.duration || '6 Months',
        salaryMin: career.salaryMin ?? 600000,
        salaryMax: career.salaryMax ?? 1200000,
        jobOpenings: career.jobOpenings || '15+',
        placementRate: career.placementRate || '85%',
        jobOpportunitiesText: Array.isArray(career.jobOpportunities)
          ? career.jobOpportunities
              .map((o: any) => (typeof o === 'string' ? o : o?.title || ''))
              .filter(Boolean)
              .join(', ')
          : '',
        description: career.description || '',
        featured: Boolean(career.featured),
        popular: Boolean(career.popular),
        active: career.active !== false,
        published: career.published !== false,
        imageUrl: career.imageUrl || career.thumbnail || '',
      });

      const assigned = (career.assignedCourses || []).map((c: any) => ({
        ...c,
        included: c.included !== false,
        requiredForCompletion: c.requiredForCompletion !== false,
      }));
      setDraftCourses(assigned);
    } else {
      setForm({
        title: '',
        slug: '',
        category: 'Data & AI',
        departments: [],
        level: 'Beginner to Advanced',
        duration: '6 Months',
        salaryMin: 600000,
        salaryMax: 1200000,
        jobOpenings: '15+',
        placementRate: '85%',
        jobOpportunitiesText: '',
        description: '',
        featured: false,
        popular: false,
        active: true,
        published: true,
        imageUrl: '',
      });
      setDraftCourses([]);
    }
  }, [career, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      if (onShowToast) onShowToast('Career title is required.', 'error');
      return;
    }

    const finalSlug = form.slug.trim() || slugify(form.title);
    setSaving(true);

    try {
      const parsedRoles = form.jobOpportunitiesText
        .split(/[,\n]+/)
        .map((role) => role.trim())
        .filter(Boolean);

      const { jobOpportunitiesText: _ignoredRolesText, ...restForm } = form;
      const payload: Record<string, any> = {
        ...restForm,
        placementRate: form.placementRate.trim() || '85%',
        jobOpportunities: parsedRoles.map((title, idx) => ({
          id: idx + 1,
          title,
          displayOrder: idx + 1,
        })),
        departments: form.departments,
        department: form.departments.join(', '),
        slug: finalSlug,
      };

      const careerId = career?.id || career?._id || career?.slug;
      let updatedData: any;

      if (isEditing && careerId) {
        updatedData = await updateAdminCareer(careerId, payload);
      } else {
        updatedData = await createAdminCareer(payload);
      }

      const resolvedId =
        updatedData?.id ||
        updatedData?._id ||
        updatedData?.career?.id ||
        updatedData?.career?._id ||
        careerId;

      // Synchronize assigned courses if present
      if (resolvedId && draftCourses.length > 0) {
        const originalCourses = career?.assignedCourses || [];
        for (const orig of originalCourses) {
          if (!draftCourses.some((d) => String(d.id) === String(orig.id))) {
            try {
              await removeCourseFromCareer(resolvedId, orig.id);
            } catch {}
          }
        }

        for (let i = 0; i < draftCourses.length; i++) {
          const course = draftCourses[i];
          try {
            await assignCourseToCareer(resolvedId, course.id, {
              sequenceOrder: i + 1,
              included: course.included !== false,
              requiredForCompletion: course.requiredForCompletion !== false,
            });
          } catch {}
        }
      }

      // Notify entire app and student tabs of real-time update
      try {
        localStorage.setItem('ingage_curriculum_sync', Date.now().toString());
        window.dispatchEvent(
          new CustomEvent('ingage_curriculum_sync', {
            detail: { courseId: finalSlug, slug: finalSlug },
          })
        );
        window.dispatchEvent(
          new CustomEvent('ingage_career_sync', {
            detail: { courseId: finalSlug, slug: finalSlug, data: payload },
          })
        );
      } catch {}

      if (onShowToast) {
        onShowToast(
          isEditing
            ? 'Career path updated successfully! Changes published live to student portal.'
            : 'Career path created successfully!',
          'success'
        );
      }

      if (onSuccess) {
        onSuccess({
          ...career,
          ...payload,
          id: resolvedId,
          _id: resolvedId,
          assignedCourses: draftCourses,
        });
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to update career path:', err);
      if (onShowToast) {
        onShowToast(err?.response?.data?.message || 'Failed to update career path.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-150">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150"
      >
        {/* Header - Matching Image 2 */}
        <div className="p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-700">
              {isEditing ? 'EDIT CONFIGURATION' : 'NEW CAREER ROADMAP'}
            </span>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              {isEditing ? 'Edit Career Path' : 'Add Career Path'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define career metadata, visibility switches, and course roadmap.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-sm text-slate-700">
          {/* SECTION 1: BASIC INFORMATION */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <span className="w-6 h-6 rounded-full bg-green-100 text-green-800 font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h3 className="font-bold text-slate-900">Basic Information</h3>
            </div>

            {/* Career Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Career Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => {
                  const newTitle = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: newTitle,
                    ...(isEditing ? {} : { slug: slugify(newTitle) }),
                  }));
                }}
                placeholder="e.g. 3D Modelling"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
              />
            </div>

            {/* Two Columns: Slug & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Slug <span className="text-slate-400 font-normal">(/roles/{form.slug || 'slug'})</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                  }
                  placeholder="3d-modelling"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category <span className="text-slate-400 font-normal">(Technology Domain)</span>
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                >
                  {domainDropdownOptions.map((domainName) => (
                    <option key={domainName} value={domainName}>
                      {domainName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Level & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Level
                </label>
                <select
                  value={form.level}
                  onChange={(e) => setForm((prev) => ({ ...prev, level: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                >
                  {LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <MultiDepartmentField
                value={form.departments}
                onChange={(next) => setForm((prev) => ({ ...prev, departments: next }))}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="3D Modeling using Terran LIDAR System"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition leading-relaxed"
              />
            </div>
          </div>

          {/* SECTION 2: CAREER DETAILS */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <span className="w-6 h-6 rounded-full bg-green-100 text-green-800 font-bold text-xs flex items-center justify-center">
                2
              </span>
              <h3 className="font-bold text-slate-900">Career Details</h3>
            </div>

            {/* Duration & Job Openings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration
                </label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
                  placeholder="e.g. 6 Months"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Openings
                </label>
                <input
                  type="text"
                  value={form.jobOpenings}
                  onChange={(e) => setForm((prev) => ({ ...prev, jobOpenings: e.target.value }))}
                  placeholder="e.g. 15+"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>
            </div>

            {/* Salary Range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Avg. Salary Min (₹/year)
                </label>
                <input
                  type="number"
                  step="50000"
                  value={form.salaryMin}
                  onChange={(e) => setForm((prev) => ({ ...prev, salaryMin: Number(e.target.value) }))}
                  placeholder="600000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Avg. Salary Max (₹/year)
                </label>
                <input
                  type="number"
                  step="50000"
                  value={form.salaryMax}
                  onChange={(e) => setForm((prev) => ({ ...prev, salaryMax: Number(e.target.value) }))}
                  placeholder="1200000"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>
            </div>

            {/* Target Career Opportunities */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Placement Rate
                </label>
                <input
                  type="text"
                  value={form.placementRate}
                  onChange={(e) => setForm((prev) => ({ ...prev, placementRate: e.target.value }))}
                  placeholder="e.g. 85%"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Job Roles (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.jobOpportunitiesText}
                  onChange={(e) => setForm((prev) => ({ ...prev, jobOpportunitiesText: e.target.value }))}
                  placeholder="e.g. DevOps Engineer, Cloud Architect, SRE"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
                />
              </div>
            </div>

            {/* Status & Visibility Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                  className="w-4 h-4 text-green-600 rounded focus:ring-green-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">Active Status</div>
                  <div className="text-[11px] text-slate-500">Allow students to enroll in this career</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">Publish in Catalog</div>
                  <div className="text-[11px] text-slate-500">Visible on student homepage & careers page</div>
                </div>
              </label>
            </div>

            {/* Badges: Featured & Trending */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                  className="w-4 h-4 text-amber-500 rounded focus:ring-amber-400"
                />
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Featured Career</span>
                </span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.popular}
                  onChange={(e) => setForm((prev) => ({ ...prev, popular: e.target.checked }))}
                  className="w-4 h-4 text-rose-500 rounded focus:ring-rose-400"
                />
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
                  <span>Trending</span>
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer - Matching Image 2 */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-100 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-xl transition shadow-xs cursor-pointer disabled:opacity-50 active:scale-95"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{isEditing ? 'Update Career' : 'Create Career'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
