import React, { useEffect, useState } from 'react';
import { GraduationCap, Search, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { getInspectionStudents, InspectionStudentItem } from '../../api/inspectionApi';

interface InspectorStudentsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorStudentsPage({ onNavigate, onShowToast }: InspectorStudentsPageProps) {
  const [students, setStudents] = useState<InspectionStudentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'AT_RISK' | 'HEALTHY'>('ALL');

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = () => {
    setLoading(true);
    getInspectionStudents()
      .then((res) => {
        if (res.success) setStudents(res.students);
      })
      .catch((err) => {
        console.error('Failed to load students for inspection:', err);
      })
      .finally(() => setLoading(false));
  };

  const filtered = students.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase());
    const matchesRisk =
      riskFilter === 'ALL' ||
      (riskFilter === 'AT_RISK' && s.isAtRisk) ||
      (riskFilter === 'HEALTHY' && !s.isAtRisk);
    return matchesSearch && matchesRisk;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-amber-400" />
            <span>Student Learning Progress Monitoring</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitor student completion trajectories, streaks, and identify learners requiring academic intervention.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or email..."
              className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 w-48 sm:w-60"
            />
          </div>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as any)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="ALL">All Students</option>
            <option value="AT_RISK">At-Risk Learners (&lt; 30% progress)</option>
            <option value="HEALTHY">Active / On Track</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <GraduationCap className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No students matching query.</p>
        </div>
      ) : (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-3">Courses</th>
                  <th className="py-3.5 px-3">Avg Progress</th>
                  <th className="py-3.5 px-3">Streak &amp; XP</th>
                  <th className="py-3.5 px-3">Risk Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{s.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{s.email}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-300">
                      {s.enrolledCoursesCount} Enrolled
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              s.averageProgress < 30 ? 'bg-red-500' : s.averageProgress < 70 ? 'bg-amber-400' : 'bg-emerald-400'
                            }`}
                            style={{ width: `${s.averageProgress}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-bold text-white">{s.averageProgress}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-400">
                      <span className="text-amber-400">🔥 {s.currentStreak}d</span> • <span className="text-purple-400">{s.xp} XP</span>
                    </td>
                    <td className="py-3.5 px-3">
                      {s.isAtRisk ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-red-500/10 text-red-400 border border-red-500/20">
                          <AlertCircle className="w-3 h-3" />
                          <span>At Risk</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>On Track</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => onNavigate(`/inspector/reports?action=new&student=${encodeURIComponent(s.name)}`)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                      >
                        File Report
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

