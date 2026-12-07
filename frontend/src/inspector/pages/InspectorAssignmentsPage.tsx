import React, { useEffect, useState } from 'react';
import { FileText, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { getInspectionAssignments, InspectionAssignmentItem } from '../../api/inspectionApi';

interface InspectorAssignmentsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorAssignmentsPage({ onNavigate, onShowToast }: InspectorAssignmentsPageProps) {
  const [assignments, setAssignments] = useState<InspectionAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getInspectionAssignments()
      .then((res) => {
        if (res.success) setAssignments(res.assignments);
      })
      .catch((err) => {
        console.error('Failed to load assignments for inspection:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-amber-400" />
            <span>Assignment Submission &amp; Grading Audits</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitor grading turnaround latency, verify instructor evaluation SLAs, and report grading bottlenecks.
          </p>
        </div>

        <button
          onClick={() => onNavigate('/inspector/reports?action=new&category=Pending%20Assignment%20Evaluations')}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-all cursor-pointer"
        >
          + File Grading SLA Report
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <FileText className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No active assignment queues found.</p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider font-mono">
                  <th className="py-3.5 px-4">Assignment / Course</th>
                  <th className="py-3.5 px-3">Submissions</th>
                  <th className="py-3.5 px-3">Evaluated</th>
                  <th className="py-3.5 px-3">Pending Grading</th>
                  <th className="py-3.5 px-3">SLA Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{a.title}</div>
                      <div className="text-[11px] text-slate-400">{a.courseTitle}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-300">
                      {a.totalSubmissions} submitted
                    </td>
                    <td className="py-3.5 px-3 font-mono text-emerald-400">
                      {a.evaluatedSubmissions} graded
                    </td>
                    <td className="py-3.5 px-3 font-mono text-amber-400 font-bold">
                      {a.pendingEvaluations} pending
                    </td>
                    <td className="py-3.5 px-3">
                      {a.overdueEvaluations > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-red-500/10 text-red-400 border border-red-500/20">
                          <AlertTriangle className="w-3 h-3" />
                          <span>{a.overdueEvaluations} Overdue</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Within SLA</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onNavigate(`/inspector/reports?action=new&assignment=${encodeURIComponent(a.title)}`)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                      >
                        Report SLA
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

