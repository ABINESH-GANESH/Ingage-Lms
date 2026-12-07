import React, { useState } from 'react';
import { Users, Search, Flame, Award, CheckCircle } from 'lucide-react';

interface StudentItem {
  id: string;
  name: string;
  email: string;
  avatar: string;
  courseTitle: string;
  progress: number;
  xp: number;
  streak: number;
  completed: boolean;
}

export const InstructorStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<StudentItem[]>([
    {
      id: 'st_1',
      name: 'Alex Student',
      email: 'student@ingageedutech.com',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
      courseTitle: 'Full Stack JavaScript Mastery',
      progress: 80,
      xp: 320,
      streak: 5,
      completed: false,
    },
    {
      id: 'st_2',
      name: 'Rohan Verma',
      email: 'rohan.v@example.com',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
      courseTitle: 'Generative AI & LLM Application Development',
      progress: 100,
      xp: 640,
      streak: 12,
      completed: true,
    },
    {
      id: 'st_3',
      name: 'Ananya Roy',
      email: 'ananya.roy@example.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      courseTitle: 'AWS Certified Solutions Architect',
      progress: 45,
      xp: 180,
      streak: 3,
      completed: false,
    },
  ]);

  const [search, setSearch] = useState('');

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.courseTitle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
            Enrolled Students
          </h1>
          <p className="text-sm text-slate-500">
            Track student learning velocity, course progress, quiz milestones, and learning streaks.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or course..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-500 bg-white"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-6">Enrolled Course</th>
                <th className="py-3 px-6">Curriculum Progress</th>
                <th className="py-3 px-6">Streak & XP</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6 flex items-center space-x-3">
                    <img
                      src={s.avatar}
                      alt={s.name}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-400">{s.email}</div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-700 font-medium">{s.courseTitle}</td>
                  <td className="py-4 px-6">
                    <div className="w-36">
                      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                        <span>{s.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all"
                          style={{ width: `${s.progress}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3 text-xs font-semibold">
                      <span className="flex items-center text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        <Flame className="w-3.5 h-3.5 mr-1" />
                        {s.streak} Days
                      </span>
                      <span className="flex items-center text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                        <Award className="w-3.5 h-3.5 mr-1" />
                        {s.xp} XP
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        s.completed
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {s.completed ? 'Completed' : 'Active Learning'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

