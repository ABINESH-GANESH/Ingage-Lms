import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Building,
  MapPin,
  Clock,
  DollarSign,
  Award,
  AlertCircle,
  Sparkles,
  Search,
  BookOpen,
  Filter,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { getAdminCourses } from '../../api/adminApi';
import {
  CourseJobData,
  getAdminCourseJobs,
  createAdminCourseJob,
  updateAdminCourseJob,
  deleteAdminCourseJob,
  toggleAdminCourseJob,
} from '../../api/courseJobApi';
import { CourseCardData } from '../../components/JobRoleCourseCard';

interface AdminCourseJobsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminCourseJobsPage: React.FC<AdminCourseJobsPageProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const [courses, setCourses] = useState<CourseCardData[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [jobs, setJobs] = useState<CourseJobData[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<CourseJobData | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [skillsStr, setSkillsStr] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [location, setLocation] = useState('Chennai / Hybrid');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [experienceLevel, setExperienceLevel] = useState('Entry Level (0-1 yrs)');
  const [minEligibilityPercentage, setMinEligibilityPercentage] = useState(15);
  const [applicationLink, setApplicationLink] = useState('');
  const [active, setActive] = useState(true);
  const [formCourseId, setFormCourseId] = useState('');

  // Load all courses on mount
  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setLoadingCourses(true);
      const res = await getAdminCourses();
      const list = Array.isArray(res) ? res : res?.courses || [];
      setCourses(list);
      if (list.length > 0 && !selectedCourseId) {
        // Select first course by default
        const firstId = String(list[0].id || list[0]._id || list[0].slug);
        setSelectedCourseId(firstId);
      }
    } catch (err: any) {
      console.error('Failed to load courses for job management:', err);
      if (onShowToast) onShowToast('Failed to load courses.', 'error');
    } finally {
      setLoadingCourses(false);
    }
  };

  // Load jobs when selectedCourseId changes
  useEffect(() => {
    if (!selectedCourseId) return;
    loadJobsForCourse(selectedCourseId);
  }, [selectedCourseId]);

  const loadJobsForCourse = async (cId: string) => {
    try {
      setLoadingJobs(true);
      const res = await getAdminCourseJobs(cId);
      if (res && res.jobs) {
        setJobs(res.jobs);
      }
    } catch (err: any) {
      console.error('Failed to load course jobs:', err);
      if (onShowToast) onShowToast('Failed to load jobs for this course.', 'error');
    } finally {
      setLoadingJobs(false);
    }
  };

  const selectedCourse = courses.find(
    (c) => String(c.id || c._id || c.slug) === selectedCourseId
  );

  const handleOpenCreateForm = () => {
    setEditingJob(null);
    setFormCourseId(selectedCourseId);
    setTitle('');
    setCompany('InGage Partner Enterprise');
    setDescription('');
    setSkillsStr('');
    setMinSalary('₹4,50,000');
    setMaxSalary('₹7,50,000');
    setLocation('Chennai / Hybrid');
    setEmploymentType('Full-time');
    setExperienceLevel('Entry Level (0-1 yrs)');
    setMinEligibilityPercentage(15);
    setApplicationLink('https://careers.ingage.biz');
    setActive(true);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (job: CourseJobData) => {
    setEditingJob(job);
    setFormCourseId(String((job as any).courseId || selectedCourseId));
    setTitle(job.title || '');
    setCompany(job.company || '');
    setDescription(job.description || '');
    setSkillsStr((job.requiredSkills || []).join(', '));
    setMinSalary(job.minSalary || '');
    setMaxSalary(job.maxSalary || '');
    setLocation(job.location || 'Chennai / Hybrid');
    setEmploymentType(job.employmentType || 'Full-time');
    setExperienceLevel(job.experienceLevel || 'Entry Level');
    setMinEligibilityPercentage(Number(job.minEligibilityPercentage) || 0);
    setApplicationLink(job.applicationLink || '');
    setActive(job.active !== false);
    setIsFormOpen(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCourseId = formCourseId || selectedCourseId;
    if (!targetCourseId) {
      if (onShowToast) onShowToast('Please select a course first.', 'error');
      return;
    }
    if (!title.trim()) {
      if (onShowToast) onShowToast('Job Title is required.', 'error');
      return;
    }
    if (!company.trim()) {
      if (onShowToast) onShowToast('Company Name is required.', 'error');
      return;
    }

    const skills = skillsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<CourseJobData> = {
      title: title.trim(),
      company: company.trim(),
      description: description.trim(),
      requiredSkills: skills,
      minSalary: minSalary.trim(),
      maxSalary: maxSalary.trim(),
      location: location.trim(),
      employmentType,
      experienceLevel,
      minEligibilityPercentage: Math.max(0, Math.min(100, Number(minEligibilityPercentage) || 0)),
      applicationLink: applicationLink.trim() || '#',
      active,
      published: true,
    };

    try {
      setSaving(true);
      if (editingJob) {
        const jobId = editingJob.id || editingJob._id || '';
        await updateAdminCourseJob(targetCourseId, jobId, {
          ...payload,
          targetCourseId,
        } as any);
        if (onShowToast) onShowToast('Job updated successfully.', 'success');
      } else {
        await createAdminCourseJob(targetCourseId, payload);
        if (onShowToast) onShowToast('Job opportunity created successfully.', 'success');
      }
      setIsFormOpen(false);
      setEditingJob(null);
      if (targetCourseId !== selectedCourseId) {
        setSelectedCourseId(targetCourseId);
      } else {
        await loadJobsForCourse(selectedCourseId);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save job.';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJob = async (job: CourseJobData) => {
    const jobId = job.id || job._id || '';
    if (!window.confirm(`Are you sure you want to delete "${job.title}"?`)) return;

    try {
      await deleteAdminCourseJob(selectedCourseId, jobId);
      if (onShowToast) onShowToast('Job opportunity deleted.', 'success');
      await loadJobsForCourse(selectedCourseId);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to delete job.';
      if (onShowToast) onShowToast(msg, 'error');
    }
  };

  const handleToggleActive = async (job: CourseJobData) => {
    const jobId = job.id || job._id || '';
    try {
      const res = await toggleAdminCourseJob(selectedCourseId, jobId);
      if (onShowToast) onShowToast(`Job ${res.active ? 'activated' : 'deactivated'}.`, 'success');
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === jobId ? { ...j, active: res.active } : j))
      );
    } catch (err: any) {
      if (onShowToast) onShowToast('Failed to update job status.', 'error');
    }
  };

  const filteredJobs = jobs.filter((j) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      (j.description || '').toLowerCase().includes(q) ||
      (j.requiredSkills || []).some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-in fade-in duration-200">
      {/* 1. Header & Breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-6 rounded-3xl shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 mb-1">
            <Briefcase className="w-4 h-4" />
            <span>Course-Specific Job Eligibility System</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            Course Job Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Configure dynamic lesson-by-lesson job milestones. As students complete lessons, matching jobs unlock immediately in their celebration popup.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/admin/courses')}
            className="px-4 py-2 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition cursor-pointer"
          >
            ← Back to Courses
          </button>
          <button
            type="button"
            onClick={handleOpenCreateForm}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">Add Related Job</span>
          </button>
        </div>
      </div>

      {/* 2. Course Selector Dropdown & Stats Bar */}
      <div className="bg-white border border-gray-200 p-5 rounded-3xl shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Select Course Dropdown */}
          <div className="flex-1 max-w-xl">
            <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              <span>Select Course to Manage Related Jobs</span>
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-2xl text-xs sm:text-sm font-bold text-gray-900 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none cursor-pointer"
            >
              {loadingCourses ? (
                <option value="">Loading courses...</option>
              ) : courses.length === 0 ? (
                <option value="">No courses available</option>
              ) : (
                courses.map((course) => {
                  const cId = String(course.id || course._id || course.slug);
                  return (
                    <option key={cId} value={cId}>
                      {course.title} {course.category ? `(${course.category})` : ''}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2 rounded-2xl bg-indigo-50 border border-indigo-100 text-center">
              <span className="block text-lg font-black text-indigo-950">{jobs.length}</span>
              <span className="text-[10px] font-bold text-indigo-600 uppercase">Total Jobs</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-100 text-center">
              <span className="block text-lg font-black text-emerald-950">
                {jobs.filter((j) => j.active !== false).length}
              </span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Active</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-amber-50 border border-amber-100 text-center">
              <span className="block text-lg font-black text-amber-950">
                {jobs.filter((j) => Number(j.minEligibilityPercentage || 0) <= 20).length}
              </span>
              <span className="text-[10px] font-bold text-amber-600 uppercase">Early Tier (≤20%)</span>
            </div>
          </div>
        </div>

        {/* Search bar inside selected course */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search jobs for this course by title, company, or required skills..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
          />
        </div>
      </div>

      {/* 3. Add / Edit Form Modal Drawer */}
      {isFormOpen && (
        <form
          onSubmit={handleSaveJob}
          className="p-6 rounded-3xl bg-slate-50 border border-indigo-200 space-y-4 shadow-sm animate-in fade-in"
        >
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <h3 className="text-sm font-extrabold text-indigo-950 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              <span>{editingJob ? 'Edit Job Opportunity' : 'Add New Related Job'}</span>
              <span className="text-xs text-gray-400 font-normal">
                for {selectedCourse?.title || 'Selected Course'}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-xs text-gray-500 hover:text-gray-800 font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Suitable Course <span className="text-rose-500">*</span>
              </label>
              <select
                value={formCourseId || selectedCourseId}
                onChange={(e) => setFormCourseId(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none font-medium text-gray-800"
              >
                {courses.map((c) => {
                  const idVal = String(c.id || c._id || c.slug);
                  return (
                    <option key={idVal} value={idVal}>
                      {c.title} {c.category ? `(${c.category})` : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Job Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior Network Engineer"
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Company Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. InGage Global Solutions"
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none"
              />
            </div>

            {/* Minimum Eligibility % Slider */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Minimum Eligibility Percentage</span>
                </label>
                <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white font-extrabold text-xs">
                  {minEligibilityPercentage}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={minEligibilityPercentage}
                onChange={(e) => setMinEligibilityPercentage(Number(e.target.value))}
                className="w-full h-2 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1 font-medium">
                <span>0% (First Lesson)</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100% (Course Final)</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Employment Type
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
                <option value="Part-time">Part-time</option>
              </select>
            </div>

            {/* Salary */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Min Salary</label>
                <input
                  type="text"
                  value={minSalary}
                  onChange={(e) => setMinSalary(e.target.value)}
                  placeholder="e.g. ₹4,50,000"
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Max Salary</label>
                <input
                  type="text"
                  value={maxSalary}
                  onChange={(e) => setMaxSalary(e.target.value)}
                  placeholder="e.g. ₹7,50,000"
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
                />
              </div>
            </div>

            {/* Location & Experience */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Chennai / Remote"
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Experience</label>
                <input
                  type="text"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  placeholder="e.g. 0-1 yrs"
                  className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
                />
              </div>
            </div>

            {/* Required Skills */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Required Skills (comma separated)
              </label>
              <input
                type="text"
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                placeholder="e.g. TCP/IP, Routing Protocols, VLANs, Wireshark"
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
              />
            </div>

            {/* Application Link */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Application Link (URL)
              </label>
              <input
                type="text"
                value={applicationLink}
                onChange={(e) => setApplicationLink(e.target.value)}
                placeholder="https://careers.ingage.biz/jobs/apply"
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none"
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Job Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the job role and responsibilities..."
                className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none resize-none"
              />
            </div>

            {/* Active Switch */}
            <div className="md:col-span-2 flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-800">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 accent-indigo-600"
                />
                <span>Active & Published to Course (Visible to eligible students)</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:text-gray-900 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving Job...' : editingJob ? 'Update Job' : 'Create Job Opportunity'}
            </button>
          </div>
        </form>
      )}

      {/* 4. Jobs Listing */}
      {loadingJobs ? (
        <div className="py-16 text-center text-xs text-gray-500 font-medium animate-pulse bg-white border border-gray-200 rounded-3xl">
          Loading jobs for {selectedCourse?.title || 'selected course'}...
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="py-16 px-6 rounded-3xl bg-white border border-gray-200 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100">
            <Briefcase className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-gray-900">
            No Job Opportunities Configured for This Course
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
            {searchQuery
              ? 'No jobs match your search keywords.'
              : `Add job opportunities linked to "${selectedCourse?.title || 'this course'}" so students see their unlocked jobs after completing each lesson.`}
          </p>
          <button
            type="button"
            onClick={handleOpenCreateForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Related Job Now</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredJobs.map((job) => {
            const jobId = job.id || job._id || '';
            const pct = Number(job.minEligibilityPercentage || 0);

            return (
              <div
                key={jobId}
                className={`p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                  job.active !== false
                    ? 'bg-white border-gray-200 hover:border-indigo-300 shadow-2xs hover:shadow-sm'
                    : 'bg-gray-50/70 border-gray-200 opacity-60'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                        pct >= 100
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : pct >= 50
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Unlocks at {pct}% Course Completion</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleActive(job)}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                        job.active !== false
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                      }`}
                      title="Click to toggle active status"
                    >
                      {job.active !== false ? '● Active' : '○ Deactivated'}
                    </button>
                  </div>

                  {/* Title & Company */}
                  <div>
                    <h3 className="text-base font-bold text-gray-900">{job.title}</h3>
                    <p className="text-xs text-gray-600 font-medium flex items-center gap-2 mt-1">
                      <span className="flex items-center gap-1 font-semibold text-gray-800">
                        <Building className="w-3.5 h-3.5 text-gray-400" />
                        <span>{job.company}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        <span>{job.location}</span>
                      </span>
                    </p>
                  </div>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {job.minSalary && (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-200">
                        {job.minSalary} {job.maxSalary ? `- ${job.maxSalary}` : ''}
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-xl bg-gray-100 text-gray-700 font-medium">
                      {job.employmentType}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-gray-100 text-gray-700 font-medium">
                      {job.experienceLevel}
                    </span>
                  </div>

                  {/* Description */}
                  {job.description && (
                    <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                      {job.description}
                    </p>
                  )}

                  {/* Skills */}
                  {job.requiredSkills && job.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg bg-indigo-50/70 text-indigo-700 text-[10px] font-semibold border border-indigo-100"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Action Footer */}
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
                  {job.applicationLink && job.applicationLink !== '#' ? (
                    <a
                      href={job.applicationLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
                    >
                      <span>Apply Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-gray-400">Direct LMS Apply</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditForm(job)}
                      className="p-2 rounded-xl text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                      title="Edit Job"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(job)}
                      className="p-2 rounded-xl text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Delete Job"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
