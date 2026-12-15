import React, { useState, useEffect } from 'react';
import {
  X,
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
  Layers,
} from 'lucide-react';
import {
  CourseJobData,
  getAdminCourseJobs,
  createAdminCourseJob,
  updateAdminCourseJob,
  deleteAdminCourseJob,
  toggleAdminCourseJob,
} from '../../api/courseJobApi';
import { CourseCardData } from '../../components/JobRoleCourseCard';

interface CourseJobsModalProps {
  isOpen: boolean;
  course: CourseCardData | null;
  onClose: () => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const CourseJobsModal: React.FC<CourseJobsModalProps> = ({
  isOpen,
  course,
  onClose,
  onShowToast,
}) => {
  const [jobs, setJobs] = useState<CourseJobData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingJob, setEditingJob] = useState<CourseJobData | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [skillsStr, setSkillsStr] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [location, setLocation] = useState('Chennai / Hybrid');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [experienceLevel, setExperienceLevel] = useState('Entry Level (0-1 yrs)');
  const [minEligibilityPercentage, setMinEligibilityPercentage] = useState(10);
  const [applicationLink, setApplicationLink] = useState('');
  const [active, setActive] = useState(true);

  const courseId = course?.id || course?._id || course?.slug || '';
  const courseTitle = course?.title || 'Course';

  // Load jobs when modal opens or course changes
  useEffect(() => {
    if (!isOpen || !courseId) return;
    loadJobs();
  }, [isOpen, courseId]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const res = await getAdminCourseJobs(String(courseId));
      if (res && res.jobs) {
        setJobs(res.jobs);
      }
    } catch (err: any) {
      console.error('Failed to load course jobs:', err);
      if (onShowToast) onShowToast('Failed to load jobs for this course.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateForm = () => {
    setEditingJob(null);
    setTitle('');
    setCompany('InGage Partner Network');
    setDescription('');
    setSkillsStr('');
    setMinSalary('₹4,50,000');
    setMaxSalary('₹7,00,000');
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
        await updateAdminCourseJob(String(courseId), jobId, payload);
        if (onShowToast) onShowToast('Job updated successfully.', 'success');
      } else {
        await createAdminCourseJob(String(courseId), payload);
        if (onShowToast) onShowToast('Job opportunity created successfully.', 'success');
      }
      setIsFormOpen(false);
      setEditingJob(null);
      await loadJobs();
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
      await deleteAdminCourseJob(String(courseId), jobId);
      if (onShowToast) onShowToast('Job opportunity deleted.', 'success');
      await loadJobs();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to delete job.';
      if (onShowToast) onShowToast(msg, 'error');
    }
  };

  const handleToggleActive = async (job: CourseJobData) => {
    const jobId = job.id || job._id || '';
    try {
      const res = await toggleAdminCourseJob(String(courseId), jobId);
      if (onShowToast) onShowToast(`Job ${res.active ? 'activated' : 'deactivated'}.`, 'success');
      setJobs((prev) =>
        prev.map((j) => (String(j.id || j._id) === jobId ? { ...j, active: res.active } : j))
      );
    } catch (err: any) {
      if (onShowToast) onShowToast('Failed to update job status.', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white border border-gray-200 rounded-3xl shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-bold text-indigo-200 uppercase tracking-wider">
                  Course Job Eligibility
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {jobs.length} Opportunities
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
                {courseTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Information Notice */}
          <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 flex items-start gap-3 text-xs text-indigo-900 leading-relaxed">
            <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-indigo-950">
                Lesson Completion-Based Job Eligibility System
              </p>
              <p className="text-indigo-800/90 mt-0.5">
                Students unlock jobs dynamically after completing each lesson inside this course. When a student completes a lesson and their progress matches or exceeds the <strong>Minimum Eligibility %</strong>, the job automatically appears in their celebration popup and dashboard.
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Configured Jobs for this Course
              </h3>
              <p className="text-xs text-gray-500">
                Active jobs ordered by unlocking milestone percentage
              </p>
            </div>
            {!isFormOpen && (
              <button
                type="button"
                onClick={handleOpenCreateForm}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Add Related Job</span>
              </button>
            )}
          </div>

          {/* Add / Edit Form Modal Drawer */}
          {isFormOpen && (
            <form
              onSubmit={handleSaveJob}
              className="p-5 rounded-3xl bg-slate-50 border border-indigo-200/80 space-y-4 shadow-sm animate-in fade-in-50"
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h4 className="text-sm font-extrabold text-indigo-950 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-600" />
                  <span>{editingJob ? 'Edit Job Opportunity' : 'Add New Related Job'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="text-xs text-gray-500 hover:text-gray-800 font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title */}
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

                {/* Company */}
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

                {/* Minimum Eligibility % */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Minimum Eligibility %</span>
                    </label>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-extrabold text-xs">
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
                    <span>0% (Any lesson)</span>
                    <span>25%</span>
                    <span>50%</span>
                    <span>75%</span>
                    <span>100% (Course Final)</span>
                  </div>
                </div>

                {/* Employment Type */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>

                {/* Salary Range */}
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

                {/* Active Status */}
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

              {/* Form Actions */}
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

          {/* Jobs Listing */}
          {loading ? (
            <div className="py-12 text-center text-xs text-gray-500 font-medium animate-pulse">
              Loading course jobs and eligibility tiers...
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-12 px-6 rounded-3xl bg-gray-50 border border-gray-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-gray-900">
                No Job Opportunities Added Yet
              </h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Add job opportunities linked to this course so students see real-time unlocked jobs as they complete each lesson.
              </p>
              <button
                type="button"
                onClick={handleOpenCreateForm}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Add First Job</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => {
                const jobId = job.id || job._id || '';
                const pct = Number(job.minEligibilityPercentage || 0);

                return (
                  <div
                    key={jobId}
                    className={`p-4 rounded-2xl border transition-all ${
                      job.active !== false
                        ? 'bg-white border-gray-200/90 hover:border-indigo-300 shadow-2xs'
                        : 'bg-gray-50/70 border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Eligibility Badge */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              pct >= 100
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : pct >= 50
                                ? 'bg-purple-100 text-purple-900 border border-purple-300'
                                : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            }`}
                          >
                            <Award className="w-3 h-3" />
                            <span>Unlocks at {pct}% Completion</span>
                          </span>

                          {/* Employment Type */}
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {job.employmentType}
                          </span>

                          {/* Status Pill */}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(job)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                              job.active !== false
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                            title="Click to toggle active status"
                          >
                            {job.active !== false ? '● Active' : '○ Deactivated'}
                          </button>
                        </div>

                        {/* Job Title & Company */}
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">{job.title}</h4>
                          <p className="text-xs text-gray-500 font-medium flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Building className="w-3.5 h-3.5 text-gray-400" />
                              <span>{job.company}</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-gray-400" />
                              <span>{job.location}</span>
                            </span>
                            {job.minSalary && (
                              <>
                                <span>•</span>
                                <span className="font-bold text-emerald-700">
                                  {job.minSalary} {job.maxSalary ? `- ${job.maxSalary}` : ''}
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        {/* Description */}
                        {job.description && (
                          <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                            {job.description}
                          </p>
                        )}

                        {/* Skills */}
                        {job.requiredSkills && job.requiredSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {job.requiredSkills.map((skill, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[10px] font-medium"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Actions */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditForm(job)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                            title="Edit Job"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            title="Delete Job"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {job.applicationLink && job.applicationLink !== '#' && (
                          <a
                            href={job.applicationLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
                          >
                            <span>Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500 shrink-0">
          <span>
            {jobs.filter((j) => j.active !== false).length} of {jobs.length} jobs currently active
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
