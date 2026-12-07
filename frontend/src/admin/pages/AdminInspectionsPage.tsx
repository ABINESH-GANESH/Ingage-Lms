import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  PlusCircle,
  X,
  UserPlus,
  ShieldCheck,
  CheckSquare,
  MessageSquare,
  Eye,
} from 'lucide-react';
import {
  getInspectionReports,
  respondInspectionReport,
  getInspectionTasks,
  createInspectionTask,
  getInspectorsList,
  InspectionReportItem,
  InspectionTaskItem,
} from '../../api/inspectionApi';

interface AdminInspectionsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminInspectionsPage({ onNavigate, onShowToast }: AdminInspectionsPageProps) {
  const [reports, setReports] = useState<InspectionReportItem[]>([]);
  const [tasks, setTasks] = useState<InspectionTaskItem[]>([]);
  const [inspectors, setInspectors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Response Modal State
  const [selectedReport, setSelectedReport] = useState<InspectionReportItem | null>(null);
  const [adminResponseText, setAdminResponseText] = useState('');
  const [reportStatus, setReportStatus] = useState<string>('Resolved');
  const [submittingResponse, setSubmittingResponse] = useState(false);

  // New Task Modal State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [assignedInspectorId, setAssignedInspectorId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [submittingTask, setSubmittingTask] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [reportsRes, tasksRes, inspectorsRes] = await Promise.all([
        getInspectionReports(),
        getInspectionTasks(),
        getInspectorsList(),
      ]);

      if (reportsRes.success) setReports(reportsRes.reports);
      if (tasksRes.success) setTasks(tasksRes.tasks);
      if (inspectorsRes.success) {
        setInspectors(inspectorsRes.inspectors);
        if (inspectorsRes.inspectors.length > 0) {
          setAssignedInspectorId(inspectorsRes.inspectors[0]._id || inspectorsRes.inspectors[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load inspection governance data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenResponse = (report: InspectionReportItem) => {
    setSelectedReport(report);
    setAdminResponseText(report.adminResponse || '');
    setReportStatus(report.status === 'Resolved' ? 'Resolved' : 'Action Required');
  };

  const handleSubmitResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;

    try {
      setSubmittingResponse(true);
      const res = await respondInspectionReport(selectedReport.id || selectedReport._id || '', {
        adminResponse: adminResponseText.trim(),
        status: reportStatus,
      });

      if (res.success) {
        if (onShowToast) onShowToast('Inspection report response saved successfully!', 'success');
        setSelectedReport(null);
        loadAllData();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to update report';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSubmittingResponse(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !assignedInspectorId) return;

    try {
      setSubmittingTask(true);
      const res = await createInspectionTask({
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignedInspectorId,
        dueDate: dueDate || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        priority,
      });

      if (res.success) {
        if (onShowToast) onShowToast('Inspection task assigned to inspector successfully!', 'success');
        setIsTaskModalOpen(false);
        setTaskTitle('');
        setTaskDescription('');
        loadAllData();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to assign task';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setSubmittingTask(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <ClipboardCheck className="w-6 h-6 text-emerald-400" />
            <span>Inspection &amp; Quality Governance</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review findings from Quality Inspectors, enforce compliance, respond to issues, and assign audit tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <CheckSquare className="w-4 h-4" />
            <span>+ Assign Inspection Task</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-400 font-medium">Pending Review Reports</div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono mt-2">
            {reports.filter((r) => r.status === 'Submitted' || r.status === 'Under Review').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Awaiting administrative response</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-400 font-medium">Action Required / Breaches</div>
          <div className="text-3xl font-extrabold text-red-400 font-mono mt-2">
            {reports.filter((r) => r.status === 'Action Required').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Faculty SLA or curriculum revisions</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs text-slate-400 font-medium">Active Inspectors</div>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono mt-2">
            {inspectors.length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Quality assurance leads assigned</p>
        </div>
      </div>

      {/* Section 1: Submitted Inspection Reports */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-400" />
              <span>Inspector Findings &amp; Quality Audit Ledger</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Reports filed by inspectors requiring administrative remediation or closure.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">{reports.length} Reports Total</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-500">No inspection reports filed yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider font-mono">
                  <th className="pb-3 px-3">Report Title &amp; Target</th>
                  <th className="pb-3 px-3">Inspector</th>
                  <th className="pb-3 px-3">Category</th>
                  <th className="pb-3 px-3">Priority</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {reports.map((r) => (
                  <tr key={r.id || r._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-3 max-w-sm">
                      <div className="font-bold text-white">{r.reportTitle}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        Course: {r.courseTitle} {r.instructorName ? `• Faculty: ${r.instructorName}` : ''}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        Filed: {new Date(r.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-amber-400 font-semibold">
                      {r.inspectorName || 'Lead Auditor'}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="bg-slate-950 px-2 py-0.5 rounded text-[11px] text-slate-300 border border-slate-800">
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
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => handleOpenResponse(r)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-all cursor-pointer"
                      >
                        Respond &amp; Resolve
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 2: Active Inspection Tasks */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              <span>Active Inspection Assignments</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tasks assigned to inspectors for syllabus and video review.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">{tasks.length} Tasks Active</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((t) => (
            <div
              key={t.id || t._id}
              className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="text-xs font-bold text-white">{t.title}</div>
                <div className="text-[11px] text-slate-400 line-clamp-2">{t.description}</div>
                <div className="text-[10px] font-mono text-slate-500 flex items-center gap-3 pt-1">
                  <span>Inspector: <span className="text-amber-400 font-semibold">{t.assignedInspectorName}</span></span>
                  <span>Due: <span className="text-slate-300">{t.dueDate}</span></span>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase bg-slate-800 text-slate-300">
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Admin Response Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl flex flex-col shadow-2xl my-8">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Administrator Review &amp; Resolution
                </span>
                <h2 className="text-base font-bold text-white mt-1.5">{selectedReport.reportTitle}</h2>
                <div className="text-xs text-slate-400">Inspector: {selectedReport.inspectorName}</div>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitResponse} className="p-6 space-y-4 text-xs">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400 font-semibold">
                  Inspector Finding Description
                </div>
                <p className="text-slate-300 leading-relaxed">{selectedReport.description}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Update Resolution Status
                </label>
                <select
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Under Review">Under Review</option>
                  <option value="Action Required">Action Required (Notify Faculty)</option>
                  <option value="Resolved">Resolved (Remediation Complete)</option>
                  <option value="Rejected">Rejected / False Positive</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Official Administrator Response &amp; Action Notes
                </label>
                <textarea
                  rows={4}
                  required
                  value={adminResponseText}
                  onChange={(e) => setAdminResponseText(e.target.value)}
                  placeholder="Detail actions taken with instructor, file re-uploads, curriculum adjustments, or remediation timeline..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResponse}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submittingResponse ? 'Saving...' : 'Save & Close Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl my-8">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Assign Inspection Task</h2>
                <p className="text-xs text-slate-400 mt-0.5">Delegate quality audit assignment to an inspector</p>
              </div>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audit Cloud DevOps Module 3 Video Quality"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Assign To Inspector
                </label>
                <select
                  value={assignedInspectorId}
                  onChange={(e) => setAssignedInspectorId(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {inspectors.map((ins) => (
                    <option key={ins._id || ins.id} value={ins._id || ins.id}>
                      {ins.name} ({ins.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Inspection Instructions / Scope
                </label>
                <textarea
                  rows={3}
                  required
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Specify review expectations, pedagogical checklist items, and focus areas..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTask}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {submittingTask ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

