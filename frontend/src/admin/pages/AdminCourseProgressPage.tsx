import React, { useState, useEffect } from 'react';
import { getAdminProgress, getAdminCourses } from '../../api/adminApi';
import { grantAdminCourseAccess, revokeAdminCourseAccess } from '../../api/learningWorkflowApi';
import { useToast } from '../../components/toast/useToast.js';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Plus,
  ShieldAlert,
  KeyRound,
  X,
  Lock,
  Unlock,
} from 'lucide-react';

export const AdminCourseProgressPage: React.FC<{
  onNavigate: (path: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}> = ({ onNavigate, onShowToast }) => {
  const { showToast } = useToast();
  const [progressList, setProgressList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Manual Grant Modal State
  const [courses, setCourses] = useState<any[]>([]);
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [granting, setGranting] = useState(false);
  const [grantForm, setGrantForm] = useState({
    userEmail: '',
    courseId: '',
    notes: 'Access granted manually by platform administrator',
  });

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const data = await getAdminProgress(search, undefined, statusFilter);
      const list = Array.isArray(data)
        ? data
        : Array.isArray((data as any)?.progress)
        ? (data as any).progress
        : Array.isArray((data as any)?.data)
        ? (data as any).data
        : [];
      setProgressList(list);
    } catch (err) {
      console.error(err);
      setProgressList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, [search, statusFilter]);

  // Load courses for the grant modal
  useEffect(() => {
    getAdminCourses()
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.courses || res?.data || [];
        setCourses(list);
        if (list.length > 0 && !grantForm.courseId) {
          setGrantForm((prev) => ({ ...prev, courseId: list[0]._id || list[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleOpenGrantModal = () => {
    setGrantForm({
      userEmail: '',
      courseId: courses.length > 0 ? courses[0]._id || courses[0].id : '',
      notes: 'Access granted manually by platform administrator',
    });
    setIsGrantModalOpen(true);
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantForm.userEmail.trim()) {
      showToast('Please enter a student email.', { type: 'error' });
      return;
    }
    if (!grantForm.courseId) {
      showToast('Please select a course.', { type: 'error' });
      return;
    }

    try {
      setGranting(true);
      await grantAdminCourseAccess({
        userId: grantForm.userEmail.trim(),
        courseId: grantForm.courseId,
        notes: grantForm.notes,
      });
      if (onShowToast) onShowToast(`Course access successfully activated for ${grantForm.userEmail}!`, 'success');
      setIsGrantModalOpen(false);
      fetchProgress();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to grant course access.';
      if (onShowToast) onShowToast(msg, 'error');
    } finally {
      setGranting(false);
    }
  };

  const handleRevokeAccess = async (item: any) => {
    const studentName = item.userName || item.studentName || item.userEmail || 'learner';
    const courseTitle = item.courseTitle || 'course';
    if (!window.confirm(`Revoke course access for "${studentName}" in "${courseTitle}"?`)) return;

    try {
      await revokeAdminCourseAccess({
        userId: item.userId || item.userEmail,
        courseId: item.courseId,
        reason: 'Revoked by Platform Administrator',
      });
      if (onShowToast) onShowToast(`Access revoked for ${studentName}.`, 'info');
      fetchProgress();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to revoke course access.';
      if (onShowToast) onShowToast(msg, 'error');
    }
  };

  const safeProgressList = Array.isArray(progressList) ? progressList : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-green-600" />
            Course Progress &amp; Access Enrollments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time curriculum progression, lesson completion counters, manual access overrides, and automated certificate issuances.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={fetchProgress}
            className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-green-600' : 'text-slate-500'}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenGrantModal}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-green-600/20 transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>+ Grant Course Access</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student, email, or course..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition"
          />
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto bg-slate-100 p-1 rounded-xl border border-slate-200/60">
          {['ALL', 'IN_PROGRESS', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-green-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 uppercase text-[11px] text-slate-500 font-semibold tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-4 py-3.5">Course</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Lessons Completed</th>
                <th className="px-4 py-3.5">Access Status</th>
                <th className="px-4 py-3.5">Enrolled Date</th>
                <th className="px-4 py-3.5">Certificate</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading && safeProgressList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-green-600 mb-2" />
                    Querying learner progress &amp; course access...
                  </td>
                </tr>
              ) : safeProgressList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    No student progress records found.
                  </td>
                </tr>
              ) : (
                safeProgressList.map((p, pIdx) => (
                  <tr key={p.id || p._id || `progress-${pIdx}-${p.userId || p.userEmail || p.studentName || 'idx'}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      <div>
                        <div className="font-semibold text-slate-900">{p.userName || p.studentName || 'Learner'}</div>
                        <div className="text-xs text-slate-400">{p.userEmail}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {p.courseTitle}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-green-600 h-full rounded-full transition-all"
                            style={{ width: `${Math.min(100, p.progressPercentage || p.percentage || 0)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">
                          {p.progressPercentage || p.percentage || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 text-xs">
                      {p.lessonsCompleted || 0}{' '}
                      <span className="text-slate-400 font-normal">/ {p.lessonsTotal || 0}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          p.status === 'COMPLETED'
                            ? 'bg-green-100 text-green-800 border border-green-200'
                            : p.status === 'REVOKED'
                            ? 'bg-red-100 text-red-800 border border-red-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {p.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 text-xs">
                      {p.enrollmentDate ? new Date(p.enrollmentDate).toLocaleDateString() : p.enrolledAt ? new Date(p.enrolledAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      {p.certificateNumber ? (
                        <span className="font-mono text-green-700 font-bold text-xs">
                          {p.certificateNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {p.verificationCode && (
                        <a
                          href={`/certificate/verify/${p.verificationCode}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-green-50 text-slate-700 hover:text-green-700 text-xs font-medium transition"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Verify</span>
                        </a>
                      )}

                      <button
                        onClick={() => handleRevokeAccess(p)}
                        className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium transition cursor-pointer"
                        title="Revoke Course Access"
                      >
                        Revoke Access
                      </button>

                      <button
                        onClick={() => onNavigate(`/admin/users/${p.userId}`)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                      >
                        User Dossier
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: Manual Course Access Override
      ========================================== */}
      {isGrantModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-green-600" />
                <span>Grant Course Access</span>
              </h3>
              <button
                onClick={() => setIsGrantModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGrantAccess} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Course *
                </label>
                <select
                  value={grantForm.courseId}
                  onChange={(e) => setGrantForm({ ...grantForm, courseId: e.target.value })}
                  required
                  aria-label="Target Course"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600"
                >
                  {courses.map((c) => (
                    <option key={c._id || c.id} value={c._id || c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student Email / User ID *
                </label>
                <input
                  type="text"
                  value={grantForm.userEmail}
                  onChange={(e) => setGrantForm({ ...grantForm, userEmail: e.target.value })}
                  placeholder="student@example.com or user ID"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Audit Notes
                </label>
                <textarea
                  value={grantForm.notes}
                  onChange={(e) => setGrantForm({ ...grantForm, notes: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsGrantModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={granting}
                  className="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold shadow-lg shadow-green-600/20 cursor-pointer disabled:opacity-50"
                >
                  {granting ? 'Granting...' : 'Activate Access'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
