import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../utils/apiBase';
import {
  BookOpen,
  Users,
  DollarSign,
  FileCheck,
  TrendingUp,
  PlusCircle,
  Eye,
  CheckCircle,
  Clock,
} from 'lucide-react';
import axios from 'axios';

interface InstructorStats {
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalStudents: number;
  totalEnrollments: number;
  revenue: number;
  grossSales: number;
  pendingAssignments: number;
}

interface InstructorDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const InstructorDashboardPage: React.FC<InstructorDashboardPageProps> = ({
  onNavigate,
}) => {
  const [stats, setStats] = useState<InstructorStats>({
    totalCourses: 4,
    publishedCourses: 3,
    draftCourses: 1,
    totalStudents: 1240,
    totalEnrollments: 2850,
    revenue: 45200,
    grossSales: 64500,
    pendingAssignments: 3,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('ingage_token');
        const apiBase = API_BASE_URL;
        const res = await axios.get(`${apiBase}/instructor/stats`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data?.stats) {
          setStats(res.data.stats);
        }
      } catch (err) {
        // Fallback to initial values for smooth UI preview
      }
    };
    fetchStats();
  }, []);

  const bestSellingCourses = [
    {
      title: 'Full Stack JavaScript Mastery: React, Node.js & Cloud',
      price: '₹799',
      enrollments: 1240,
      stock: 'Published',
      revenue: '₹9,90,760',
    },
    {
      title: 'Generative AI & LLM Application Development',
      price: '₹1,199',
      enrollments: 850,
      stock: 'Published',
      revenue: '₹10,19,150',
    },
    {
      title: 'AWS Certified Solutions Architect & Cloud Engineering',
      price: '₹999',
      enrollments: 760,
      stock: 'Published',
      revenue: '₹7,59,240',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#142B4A] to-[#2563EB] text-white p-6 sm:p-8 rounded-3xl shadow-lg">
        <div>
          <span className="text-cyan-300 text-xs font-semibold uppercase tracking-wider">
            Faculty Management Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Plus_Jakarta_Sans'] mt-1">
            Instructor Overview
          </h1>
          <p className="text-slate-200 text-sm mt-1">
            Monitor course performance, curriculum delivery, and student submissions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('/instructor/courses')}
            className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-white text-[#142B4A] font-semibold text-sm hover:bg-slate-100 transition shadow-md"
          >
            <PlusCircle className="w-4 h-4 text-blue-600" />
            <span>Create Course</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards - Matching Reference Image 3 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Courses */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Courses
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            {stats.totalCourses}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
            <span>{stats.publishedCourses} Published</span>
            <span>{stats.draftCourses} Drafts</span>
          </div>
        </div>

        {/* Total Students */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Students
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            {stats.totalStudents}
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-2 flex items-center">
            <TrendingUp className="w-3.5 h-3.5 mr-1" /> +14% from last month
          </p>
        </div>

        {/* Total Enrollments */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Enrolment
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            {stats.totalEnrollments}
          </div>
          <p className="text-xs text-slate-500 mt-2">Across all active batches</p>
        </div>

        {/* Earnings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Faculty Earnings
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            ₹{stats.revenue.toLocaleString()}
          </div>
          <p className="text-xs text-amber-600 font-medium mt-2">
            70% Instructor Payout Share
          </p>
        </div>
      </div>

      {/* Selling Report & Course Statistics Chart Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-base font-['Plus_Jakarta_Sans']">
              Course Statistics
            </h3>
            <span className="text-xs text-slate-400">Weekly Enrolments</span>
          </div>
          {/* Bar representation */}
          <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-100">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
              const heights = ['45%', '70%', '35%', '85%', '60%', '95%', '50%'];
              return (
                <div key={day} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    style={{ height: heights[idx] }}
                    className="w-full bg-cyan-500/80 hover:bg-cyan-600 rounded-t-lg transition-all"
                  />
                  <span className="text-[11px] font-medium text-slate-400">{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-base font-['Plus_Jakarta_Sans']">
              Selling Report
            </h3>
            <span className="text-xs text-emerald-600 font-medium">Revenue Growth</span>
          </div>
          {/* Trend line representation */}
          <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-100">
            {['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((w, idx) => {
              const heights = ['40%', '60%', '75%', '90%'];
              return (
                <div key={w} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    style={{ height: heights[idx] }}
                    className="w-full bg-blue-600/80 hover:bg-blue-600 rounded-t-lg transition-all"
                  />
                  <span className="text-[11px] font-medium text-slate-400">{w}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Best Selling Courses Table - Matching Reference Image 3 */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-base font-['Plus_Jakarta_Sans']">
            Best Selling Courses
          </h3>
          <button
            onClick={() => onNavigate('/instructor/courses')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View All Courses &rarr;
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                <th className="py-3 px-6">Course Title</th>
                <th className="py-3 px-6">Price</th>
                <th className="py-3 px-6">Enrolled</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bestSellingCourses.map((c, i) => (
                <tr key={i} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6 font-semibold text-slate-800">{c.title}</td>
                  <td className="py-4 px-6 text-slate-600">{c.price}</td>
                  <td className="py-4 px-6 text-slate-700 font-medium">{c.enrollments}</td>
                  <td className="py-4 px-6">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {c.stock}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-bold text-slate-900">{c.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

