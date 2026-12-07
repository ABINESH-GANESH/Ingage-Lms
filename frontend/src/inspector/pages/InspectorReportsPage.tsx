import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  AlertCircle,
  CheckCircle2,
  PlusCircle,
  X,
  Search,
  Filter,
  Eye,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import {
  getInspectionReports,
  createInspectionReport,
  InspectionReportItem,
  ChecklistResult,
} from '../../api/inspectionApi';

const REPORT_CATEGORIES = [
  'Course Quality',
  'Instructor Activity',
  'Student Learning Progress',
  'Missing Learning Materials',
  'Video or PDF Access Problems',
  'Pending Assignment Evaluations',
  'Incomplete Course Structure',
  'Platform Policy & Integrity',
];

interface InspectorReportsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorReportsPage({ onNavigate, onShowToast }: InspectorReportsPageProps) {
  const [reports, setReports] = useState<InspectionReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // View Details Modal
  const [activeReport, setActiveReport] = useState<InspectionReportItem | null>(null);

  // New Report Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [reportCategory, setReportCategory] = useState(REPORT_CATEGORIES[0]);
  const [courseTitle, setCourseTitle] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = () => {
    setLoading(true);
    getInspectionReports()
      .then((res) => {
        if (res.success) setReports(res.reports);
      })
      .catch((err) => {
        console.error('Failed to load inspection reports:', err);
      })
      .finally(() => setLoading(false));
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim() || !description.trim()) return;

    try {
      setSubmitting(true);
      const res = await createInspectionReport({
        reportTitle: reportTitle.trim(),
        reportCategory,
        courseTitle: courseTitle.trim() || 'General Learning Program',
        instructorName: instructorName.trim() || 'INGAGE Faculty',
        description: description.trim(),
        checklistResults: [],
        priority,
      });

      if (res.success) {
        if (onShowToast) onShowToast('Inspection report submitted to Administrator successfully!', 'success');
        setIsCreateOpen(false);
        setReportTitle('');
        setDescription('');
        setCourseTitle('');
        setInstructorName('');
        loadReports();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit report';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = reports.filter((r) => {
    const matchesSearch =
      r.reportTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.reportCategory.toLowerCase().includes(search.toLowerCase()) ||
      (r.courseTitle && r.courseTitle.toLowerCase().includes(search.toLowerCase()));
    const matchesPriority = priorityFilter === 'ALL' || r.priority === priorityFilter;
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesPriority && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ClipboardCheck className="w-6 h-6 text-amber-400" />
            <span>Inspection Reports &amp; Findings</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Submitted quality audit reports, compliance notices, and administrative resolution workflows.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>+ Create Inspection Report</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search report title, course, or category..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="ALL">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Action Required">Action Required</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {/* Reports Table */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <ClipboardCheck className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No inspection reports match your criteria.</p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider font-mono">
                  <th className="py-3.5 px-4">Report Details</th>
                  <th className="py-3.5 px-3">Category</th>
                  <th className="py-3.5 px-3">Priority</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Admin Response</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((r) => {
                  const rId = r.id || r._id || '';
                  return (
                    <tr key={rId} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-white">{r.reportTitle}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">{r.courseTitle}</div>
                        <div className="text-[10px] font-mono text-slate-500 pt-0.5">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="text-[11px] font-medium text-slate-300 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800">
                          {r.reportCategory}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded uppercase ${
                            r.priority === 'Critical'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : r.priority === 'High'
                              ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {r.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded uppercase ${
                            r.status === 'Resolved'
                              ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
                              : r.status === 'Action Required'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : r.status === 'Under Review'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        {r.adminResponse ? (
                          <div className="text-[11px] text-emerald-400 font-medium line-clamp-1 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {r.adminResponse}
                          </div>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-500 italic">Pending review</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setActiveReport(r)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Findings</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Report Detail Modal */}
      {activeReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col shadow-2xl my-auto sm:my-8">
            <div className="p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {activeReport.reportCategory}
                </span>
                <h2 className="text-lg font-bold text-white mt-1.5">{activeReport.reportTitle}</h2>
                <div className="text-xs text-slate-400 mt-0.5">
                  Target: {activeReport.courseTitle} • Filed on {new Date(activeReport.createdAt).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={() => setActiveReport(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {/* Meta pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold text-slate-300">Priority:</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {activeReport.priority}
                </span>
                <span className="text-xs font-mono font-bold text-slate-300 ml-2">Status:</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-slate-800 text-slate-200">
                  {activeReport.status}
                </span>
              </div>

              {/* Description */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1">
                <div className="text-slate-400 font-semibold uppercase text-[10px] font-mono tracking-wider">
                  Inspector Findings &amp; Summary
                </div>
                <p className="text-slate-200 leading-relaxed">{activeReport.description}</p>
              </div>

              {/* Checklist Results if present */}
              {Array.isArray(activeReport.checklistResults) && activeReport.checklistResults.length > 0 && (
                <div className="space-y-2">
                  <div className="text-slate-400 font-semibold uppercase text-[10px] font-mono tracking-wider">
                    Itemized Checklist Results
                  </div>
                  <div className="space-y-1.5">
                    {activeReport.checklistResults.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-300">{item.item}</span>
                        <span
                          className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded ${
                            item.status === 'Pass'
                              ? 'text-emerald-400 bg-emerald-500/10'
                              : 'text-amber-400 bg-amber-500/10'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Official Response */}
              <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-xl space-y-1.5">
                <div className="text-emerald-400 font-bold uppercase text-[10px] font-mono tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Platform Administration Response</span>
                </div>
                {activeReport.adminResponse ? (
                  <p className="text-slate-200 leading-relaxed">{activeReport.adminResponse}</p>
                ) : (
                  <p className="text-slate-500 italic">
                    Report is currently queued for Administrator review. Resolution notes will appear here once reviewed.
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setActiveReport(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Report Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl flex flex-col shadow-2xl my-8">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Create Inspection Report</h2>
                <p className="text-xs text-slate-400 mt-0.5">Submit quality or compliance findings to Admin</p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Report Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Module 4 Video Link Broken / Inaudible Audio"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {REPORT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Target Course (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Course Title"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Related Faculty (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Instructor Name"
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Detailed Issue Description &amp; Proposed Action
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe the discrepancy, specific lesson timestamp, missing resources, or academic SLA violation..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

