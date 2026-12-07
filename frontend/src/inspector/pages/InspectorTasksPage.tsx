import React, { useEffect, useState } from 'react';
import { CheckSquare, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getInspectionTasks, updateTaskStatus, InspectionTaskItem } from '../../api/inspectionApi';

interface InspectorTasksPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InspectorTasksPage({ onNavigate, onShowToast }: InspectorTasksPageProps) {
  const [tasks, setTasks] = useState<InspectionTaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = () => {
    setLoading(true);
    getInspectionTasks()
      .then((res) => {
        if (res.success) setTasks(res.tasks);
      })
      .catch((err) => {
        console.error('Failed to load inspection tasks:', err);
      })
      .finally(() => setLoading(false));
  };

  const handleStatusChange = async (taskId: string, newStatus: 'Pending' | 'In Progress' | 'Completed') => {
    try {
      await updateTaskStatus(taskId, newStatus);
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId || t._id === taskId ? { ...t, status: newStatus } : t))
      );
      if (onShowToast) onShowToast(`Task status updated to "${newStatus}"`, 'success');
    } catch (err: any) {
      if (onShowToast) onShowToast('Failed to update task status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <CheckSquare className="w-6 h-6 text-amber-400" />
            <span>Assigned Inspection Tasks</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Tasks assigned directly by Platform Administrators for quality assurance and curriculum verification.
          </p>
        </div>

        <button
          onClick={() => onNavigate('/inspector/courses')}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-all cursor-pointer"
        >
          Audit Course Catalog →
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
          <CheckSquare className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No inspection tasks assigned at this moment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const taskId = task.id || task._id || '';
            return (
              <div
                key={taskId}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded uppercase ${
                        task.priority === 'Critical'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : task.priority === 'High'
                          ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {task.priority} Priority
                    </span>
                    <h3 className="text-sm font-bold text-white">{task.title}</h3>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
                    {task.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-500 pt-1">
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Due Date: <span className="text-white">{task.dueDate}</span>
                    </span>
                    {task.assignedCourseTitle && (
                      <span>
                        Target: <span className="text-slate-300 font-sans">{task.assignedCourseTitle}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(taskId, e.target.value as any)}
                    className={`bg-slate-950 border rounded-xl px-3 py-2 text-xs font-mono font-semibold focus:outline-none cursor-pointer ${
                      task.status === 'Completed'
                        ? 'border-emerald-500/40 text-emerald-400'
                        : 'border-amber-500/40 text-amber-400'
                    }`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

