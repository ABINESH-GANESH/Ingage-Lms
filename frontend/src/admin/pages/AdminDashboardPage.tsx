import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  BookOpen,
  ClipboardCheck,
  Award,
  Users,
  CheckCircle2,
  Clock,
  RefreshCw,
  Plus,
  ArrowRight,
  TrendingUp,
  FileText,
  MessageSquare,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import { getDashboardOverview } from '../../api/adminApi';

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
  onShowToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate, onShowToast }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getDashboardOverview();
      setData(res?.stats || res?.overview || null);
    } catch (err: any) {
      console.warn('Dashboard fetch error:', err);
      if (onShowToast) onShowToast('Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real Firestore KPI values from backend
  const totalLearningPaths = Number(data?.totalLearningPaths || 0);
  const publishedLearningPaths = Number(data?.publishedLearningPaths || 0);
  const draftLearningPaths = Number(data?.draftLearningPaths || 0);

  const totalCourses = Number(data?.totalCourses || 0);
  const publishedCourses = Number(data?.publishedCourses || 0);
  const draftCourses = Number(data?.draftCourses || 0);

  const totalActivities = Number(data?.totalActivities || 0);
  const activityBreakdown = data?.activityBreakdown || {
    lessons: 0,
    checks: 0,
    completions: 0,
    surveys: 0,
  };

  const totalStudentsEnrolled = Number(data?.totalStudentsEnrolled || data?.totalEnrollments || 0);
  const courseCompletions = data?.courseCompletions || {
    completedEnrollments: Number(data?.completedEnrollments || 0),
    inProgressEnrollments: 0,
    completionRate: Number(data?.completionRate || 0),
    totalCertificates: Number(data?.totalCertificates || 0),
  };

  const recentActivities: any[] = Array.isArray(data?.recentActivities) ? data.recentActivities : [];

  const formatTimeAgo = (ts?: string) => {
    if (!ts) return 'Recently';
    try {
      const diffSec = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
      if (diffSec < 60) return 'Just now';
      if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
      if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
      return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans text-[#172B4D]">
      {/* ── Top Header Banner ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#DCEEFF] text-[#0B537D] text-xs font-bold uppercase tracking-wider">
              INGAGE EDUTECH
            </span>
            <span className="text-xs text-slate-500 font-medium">Real-Time Firestore Analytics</span>
          </div>
          <h1 className="text-2xl font-bold text-[#172B4D] tracking-tight mt-1.5">
            Admin Learning Management Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Architecture: <strong className="text-[#0B537D]">Learning Path → Course → Activities</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-[#172B4D] shadow-xs transition-all cursor-pointer"
            title="Refresh statistics from Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#0B537D] ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Stats</span>
          </button>
          <button
            onClick={() => onNavigate('/admin/learning-paths')}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0B537D] hover:bg-[#084163] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Learning Path Studio</span>
          </button>
        </div>
      </div>

      {/* ── Required 8 Real-Time Firestore KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Learning Paths */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#0B537D]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Learning Paths
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B537D] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-[#172B4D] tracking-tight">
              {totalLearningPaths}
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                {publishedLearningPaths} Published
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
                {draftLearningPaths} Draft
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2: Total Courses */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#0B537D]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Courses
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-[#172B4D] tracking-tight">
              {totalCourses}
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                {publishedCourses} Published
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                {draftCourses} Draft
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Total Activities */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#0B537D]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Activities
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-[#172B4D] tracking-tight">
              {totalActivities}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
              <span>{activityBreakdown.lessons || 0} Lessons</span>
              <span>•</span>
              <span>{activityBreakdown.checks || 0} Checks</span>
              <span>•</span>
              <span>{activityBreakdown.completions || 0} Badges</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Students Enrolled */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#0B537D]/50 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Students Enrolled
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-[#172B4D] tracking-tight">
              {totalStudentsEnrolled}
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{courseCompletions.completionRate || 0}% Completion Rate</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Middle Section: Course Completion Statistics & Architecture Workflow ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Course Completion Statistics (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-[#172B4D]">Course Completion Statistics</h2>
              <p className="text-xs text-slate-500">Student enrollment progression and certificate attainment</p>
            </div>
            <button
              onClick={() => onNavigate('/admin/progress')}
              className="text-xs font-semibold text-[#0B537D] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View Enrollments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200">
              <span className="text-[11px] font-semibold uppercase text-slate-500">Total Enrollments</span>
              <div className="text-2xl font-bold text-[#172B4D] mt-1">{totalStudentsEnrolled}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[11px] font-semibold uppercase text-emerald-700">Completed</span>
              <div className="text-2xl font-bold text-emerald-900 mt-1">
                {courseCompletions.completedEnrollments || 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
              <span className="text-[11px] font-semibold uppercase text-blue-700">Completion Rate</span>
              <div className="text-2xl font-bold text-blue-900 mt-1">
                {courseCompletions.completionRate || 0}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[11px] font-semibold uppercase text-amber-700">Certificates Minted</span>
              <div className="text-2xl font-bold text-amber-900 mt-1">
                {courseCompletions.totalCertificates || 0}
              </div>
            </div>
          </div>

          {/* Visual Progress Bar */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span>Overall Platform Completion Benchmark</span>
              <span className="font-bold text-[#172B4D]">{courseCompletions.completionRate || 0}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-linear-to-r from-[#0B537D] to-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(5, courseCompletions.completionRate || 0))}%` }}
              />
            </div>
          </div>
        </div>

        {/* New Learning Architecture & Quick Actions (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCEEFF] text-[#0B537D] flex items-center justify-center font-bold text-xs">
              LMS
            </div>
            <div>
              <h2 className="text-base font-bold text-[#172B4D]">Google Skills Architecture</h2>
              <p className="text-xs text-slate-500">Unified 3-tier Learning Model</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-slate-700">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FA] border border-slate-200">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#172B4D] text-white flex items-center justify-center font-bold text-[11px]">
                  1
                </span>
                <div>
                  <div className="font-semibold text-[#172B4D]">Learning Path</div>
                  <div className="text-[11px] text-slate-500">Groups related courses into career tracks</div>
                </div>
              </div>
              <span className="font-bold text-[#0B537D]">{totalLearningPaths} Paths</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FA] border border-slate-200">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#0B537D] text-white flex items-center justify-center font-bold text-[11px]">
                  2
                </span>
                <div>
                  <div className="font-semibold text-[#172B4D]">Course</div>
                  <div className="text-[11px] text-slate-500">Modules with duration, points & objectives</div>
                </div>
              </div>
              <span className="font-bold text-[#0B537D]">{totalCourses} Courses</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7FA] border border-slate-200">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px]">
                  3
                </span>
                <div>
                  <div className="font-semibold text-[#172B4D]">Activities (4 Types)</div>
                  <div className="text-[11px] text-slate-500">Lesson • Check Quiz • Badge Claim • Survey</div>
                </div>
              </div>
              <span className="font-bold text-[#0B537D]">{totalActivities} Items</span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('/admin/learning-paths')}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0B537D] hover:bg-[#084163] text-white text-xs font-semibold transition cursor-pointer"
          >
            <span>Open Learning Path & Activity Studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Recent Learning Activities (Real Firestore Data) ── */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#172B4D]">Recent Learning Activities</h2>
            <p className="text-xs text-slate-500">Live student learning, video playback & quiz completions</p>
          </div>
          <span className="text-xs text-slate-500 font-medium">Real-Time Firestore Feed</span>
        </div>

        {recentActivities.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <Clock className="w-7 h-7 text-slate-300 mx-auto" />
            <p>No student learning events recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 font-semibold">
                  <th className="pb-3 pr-4">Student</th>
                  <th className="pb-3 px-4">Course</th>
                  <th className="pb-3 px-4">Activity</th>
                  <th className="pb-3 px-4">Type</th>
                  <th className="pb-3 px-4 text-center">Status</th>
                  <th className="pb-3 px-4 text-right">Points</th>
                  <th className="pb-3 pl-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#DCEEFF] text-[#0B537D] font-bold text-[11px] flex items-center justify-center shrink-0">
                          {act.studentName?.charAt(0).toUpperCase() || 'S'}
                        </div>
                        <span className="font-semibold text-[#172B4D]">{act.studentName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium max-w-[200px] truncate">
                      {act.courseTitle}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[220px] truncate">
                      {act.activityTitle}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          act.activityType === 'CHECK'
                            ? 'bg-purple-50 text-purple-700'
                            : act.activityType === 'COMPLETION'
                            ? 'bg-amber-50 text-amber-800'
                            : act.activityType === 'SURVEY'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {act.activityType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {act.completed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-blue-600 font-medium text-[11px]">
                          <Clock className="w-3.5 h-3.5" />
                          <span>In Progress</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-800">
                      +{act.pointsEarned || 0} pts
                    </td>
                    <td className="py-3 pl-4 text-right text-slate-400 font-medium whitespace-nowrap">
                      {formatTimeAgo(act.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
