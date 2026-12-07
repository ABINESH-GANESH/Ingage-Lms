import React, { useEffect, useState } from 'react';
import { Users, Search, AlertCircle, BookOpen, Clock } from 'lucide-react';
import { getInspectionInstructors, InspectionInstructorItem } from '../../api/inspectionApi';

interface InspectorInstructorsPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorInstructorsPage({ onNavigate, onShowToast }: InspectorInstructorsPageProps) {
  const [instructors, setInstructors] = useState<InspectionInstructorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadInstructors();
  }, []);

  const loadInstructors = () => {
    setLoading(true);
    getInspectionInstructors()
      .then((res) => {
        if (res.success) setInstructors(res.instructors);
      })
      .catch((err) => {
        console.error('Failed to load instructors for inspection:', err);
      })
      .finally(() => setLoading(false));
  };

  const filtered = instructors.filter(
    (i) => i.name.toLowerCase().includes(search.toLowerCase()) || i.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-amber-400" />
            <span>Faculty &amp; Instructor Activity Monitoring</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track instructor syllabus updates, lesson freshness, and student assignment turnaround SLAs.
          </p>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search instructor or email..."
            className="bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 w-48 sm:w-60"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <Users className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No instructors found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((inst) => (
            <div
              key={inst.id}
              className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all shadow-lg"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src={inst.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(inst.name)}`}
                    alt={inst.name}
                    className="w-12 h-12 rounded-full border border-slate-700 bg-slate-800 object-cover"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-white">{inst.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">{inst.email}</p>
                    <span className="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold uppercase">
                      {inst.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
                    <div className="text-slate-400 text-[10px] uppercase font-mono">Courses Created</div>
                    <div className="text-base font-bold text-white mt-1 font-mono">
                      {inst.totalCourses} <span className="text-xs text-emerald-400">({inst.publishedCourses} live)</span>
                    </div>
                  </div>
                  <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
                    <div className="text-slate-400 text-[10px] uppercase font-mono">Pending Reviews</div>
                    <div className="text-base font-bold text-amber-400 mt-1 font-mono">
                      {inst.pendingAssignments} tasks
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-end">
                <button
                  onClick={() => onNavigate(`/inspector/reports?action=new&instructor=${encodeURIComponent(inst.name)}`)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
                >
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>File Activity Observation</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

