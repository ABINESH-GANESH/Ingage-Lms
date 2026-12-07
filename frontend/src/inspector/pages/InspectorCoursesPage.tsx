import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Filter,
  Layers,
  Video,
  FileText,
  User,
} from 'lucide-react';
import {
  getInspectionCourses,
  createInspectionReport,
  InspectionCourseItem,
  ChecklistResult,
} from '../../api/inspectionApi';

const DEFAULT_CHECKLIST_ITEMS = [
  'Course title is appropriate',
  'Course description is clear',
  'Course thumbnail is available',
  'Course modules are properly organized',
  'Lessons contain appropriate content',
  'Video lessons are accessible',
  'PDF materials are accessible',
  'Learning objectives are clear',
  'Course content is relevant',
  'Course structure is complete',
];

interface InspectorCoursesPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorCoursesPage({ onNavigate, onShowToast }: InspectorCoursesPageProps) {
  const [courses, setCourses] = useState<InspectionCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Inspection Modal State
  const [selectedCourse, setSelectedCourse] = useState<InspectionCourseItem | null>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [checklist, setChecklist] = useState<ChecklistResult[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = () => {
    setLoading(true);
    getInspectionCourses()
      .then((res) => {
        if (res.success) setCourses(res.courses);
      })
      .catch((err) => {
        console.error('Failed to load courses for audit:', err);
      })
      .finally(() => setLoading(false));
  };

  const openAuditModal = (course: InspectionCourseItem) => {
    setSelectedCourse(course);
    setReportTitle(`Course Pedagogical Audit: ${course.title}`);
    setPriority('Medium');
    setDescription(`Comprehensive inspection of syllabus, video resolution, and resource accessibility for "${course.title}".`);
    setChecklist(
      DEFAULT_CHECKLIST_ITEMS.map((item) => ({
        item,
        status: 'Pass',
        comment: '',
      }))
    );
  };

  const handleChecklistChange = (index: number, field: 'status' | 'comment', value: string) => {
    const updated = [...checklist];
    if (field === 'status') {
      updated[index].status = value as 'Pass' | 'Needs Improvement' | 'Not Applicable';
    } else {
      updated[index].comment = value;
    }
    setChecklist(updated);
  };

  const handleSubmitAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;

    try {
      setSubmitting(true);
      await createInspectionReport({
        reportTitle,
        reportCategory: 'Course Quality',
        courseId: selectedCourse.id,
        courseTitle: selectedCourse.title,
        instructorName: selectedCourse.instructorName,
        description,
        checklistResults: checklist,
        priority,
      });

      if (onShowToast) {
        onShowToast(`Inspection report submitted for "${selectedCourse.title}" successfully!`, 'success');
      }
      setSelectedCourse(null);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit report';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCourses = courses.filter((c) => {
    const matchesSearch = c.title.toLowerCase().includes(search.toLowerCase()) || c.instructorName.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || c.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = ['ALL', ...Array.from(new Set(courses.map((c) => c.category).filter(Boolean)))];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-amber-400" />
            <span>Course Quality &amp; Curriculum Audit</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Conduct formal 10-point educational inspections on live courses, review lesson materials, and file reports.
          </p>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course or faculty..."
              className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 w-48 sm:w-60"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Tracks' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No courses matching your filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((c) => (
            <div
              key={c.id}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-all shadow-lg"
            >
              <div>
                <div className="relative h-44 w-full bg-slate-950 overflow-hidden">
                  <img
                    src={c.thumbnail || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'}
                    alt={c.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-slate-950/80 backdrop-blur-md text-amber-400 border border-amber-500/30">
                    {c.category}
                  </div>
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-emerald-500/20 backdrop-blur-md text-emerald-400 border border-emerald-500/30">
                    {c.status}
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                    {c.title}
                  </h3>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>{c.instructorName}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 text-center">
                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
                      <div className="font-bold text-white">{c.totalModules}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Modules</div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
                      <div className="font-bold text-white">{c.totalLessons}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Lessons</div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
                      <div className="font-bold text-white">{c.enrolledCount}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Students</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <button
                  onClick={() => openAuditModal(c)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-all cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4 text-amber-400" />
                  <span>Audit &amp; File 10-Point Checklist</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 10-Point Checklist Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90dvh] flex flex-col shadow-2xl my-auto sm:my-8">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  Pedagogical Audit Report
                </span>
                <h2 className="text-lg font-bold text-white mt-1">
                  {selectedCourse.title}
                </h2>
                <p className="text-xs text-slate-400">Faculty: {selectedCourse.instructorName}</p>
              </div>
              <button
                onClick={() => setSelectedCourse(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitAudit} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Report Header Config */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Audit Title
                  </label>
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Priority Level
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                    <option value="Critical">Critical Issue</option>
                  </select>
                </div>
              </div>

              {/* 10-Point Checklist Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Formal 10-Point Quality Checklist</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">Mandatory Criteria</span>
                </div>

                <div className="space-y-2.5">
                  {checklist.map((item, idx) => (
                    <div
                      key={item.item}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-200">
                          {idx + 1}. {item.item}
                        </span>

                        <div className="flex items-center gap-3">
                          {(['Pass', 'Needs Improvement', 'Not Applicable'] as const).map((opt) => (
                            <label key={opt} className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="radio"
                                name={`check_${idx}`}
                                checked={item.status === opt}
                                onChange={() => handleChecklistChange(idx, 'status', opt)}
                                className="text-amber-500 focus:ring-amber-400"
                              />
                              <span
                                className={`text-[11px] font-mono ${
                                  opt === 'Pass'
                                    ? 'text-emerald-400'
                                    : opt === 'Needs Improvement'
                                    ? 'text-amber-400'
                                    : 'text-slate-400'
                                }`}
                              >
                                {opt}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Observation notes / timestamp (optional)"
                        value={item.comment || ''}
                        onChange={(e) => handleChecklistChange(idx, 'comment', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* General Findings Textarea */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Overall Audit Summary &amp; Recommendations for Admin
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="Detail curriculum coherence, audio/video clarity, missing attachments, and requested remediation..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCourse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting Report...' : 'Submit Inspection Report to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

