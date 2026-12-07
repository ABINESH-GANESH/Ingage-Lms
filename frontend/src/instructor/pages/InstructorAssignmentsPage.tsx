import React, { useState } from 'react';
import { FileText, CheckCircle, Clock, Eye, Download, MessageSquare } from 'lucide-react';

interface Submission {
  id: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  assignmentTitle: string;
  submittedAt: string;
  fileUrl: string;
  fileName: string;
  status: 'Submitted' | 'Under Review' | 'Evaluated' | 'Resubmission Required';
  marks?: number;
  feedback?: string;
}

export const InstructorAssignmentsPage: React.FC = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([
    {
      id: 'sub_1',
      studentName: 'Alex Student',
      studentEmail: 'student@ingageedutech.com',
      courseTitle: 'Full Stack JavaScript Mastery: React, Node.js & Cloud',
      assignmentTitle: 'Capstone Milestone 1: Architectural Specification',
      submittedAt: 'Today, 11:30 AM',
      fileUrl: '/uploads/submissions/sample.pdf',
      fileName: 'alex_architecture_spec_v1.pdf',
      status: 'Submitted',
    },
    {
      id: 'sub_2',
      studentName: 'Priya Sharma',
      studentEmail: 'priya.sharma@example.com',
      courseTitle: 'Generative AI & LLM Application Development',
      assignmentTitle: 'RAG Pipeline Implementation',
      submittedAt: 'Yesterday, 04:15 PM',
      fileUrl: '/uploads/submissions/sample2.zip',
      fileName: 'priya_rag_pipeline.zip',
      status: 'Evaluated',
      marks: 92,
      feedback: 'Excellent implementation of vector similarity search and error handling.',
    },
  ]);

  const [selectedSub, setSelectedSub] = useState<Submission | null>(null);
  const [marksInput, setMarksInput] = useState<number>(85);
  const [feedbackInput, setFeedbackInput] = useState<string>('');

  const handleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;

    setSubmissions(
      submissions.map((s) => {
        if (s.id === selectedSub.id) {
          return {
            ...s,
            status: 'Evaluated',
            marks: marksInput,
            feedback: feedbackInput,
          };
        }
        return s;
      })
    );
    setSelectedSub(null);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 font-['Plus_Jakarta_Sans']">
          Assignment Evaluations
        </h1>
        <p className="text-sm text-slate-500">
          Review student assignment submissions, download code attachments, and provide grades with personalized feedback.
        </p>
      </div>

      {/* Submissions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-base font-['Plus_Jakarta_Sans']">
            Recent Submissions
          </h3>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
            {submissions.filter((s) => s.status === 'Submitted').length} Pending Review
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold border-b border-slate-200">
                <th className="py-3 px-6">Student</th>
                <th className="py-3 px-6">Assignment</th>
                <th className="py-3 px-6">Course</th>
                <th className="py-3 px-6">Submitted File</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6 font-semibold text-slate-900">
                    <div>{s.studentName}</div>
                    <div className="text-xs text-slate-400 font-normal">{s.studentEmail}</div>
                  </td>
                  <td className="py-4 px-6 text-slate-800 font-medium">{s.assignmentTitle}</td>
                  <td className="py-4 px-6 text-slate-600 text-xs">{s.courseTitle}</td>
                  <td className="py-4 px-6">
                    <a
                      href={s.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      {s.fileName}
                    </a>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        s.status === 'Evaluated'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {s.status === 'Evaluated' ? `Evaluated (${s.marks}/100)` : 'Pending Grade'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => {
                        setSelectedSub(s);
                        setMarksInput(s.marks || 85);
                        setFeedbackInput(s.feedback || '');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition"
                    >
                      {s.status === 'Evaluated' ? 'Re-evaluate' : 'Grade'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grading Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900 font-['Plus_Jakarta_Sans']">
              Grade Submission: {selectedSub.studentName}
            </h2>
            <p className="text-xs text-slate-500">
              {selectedSub.assignmentTitle} &bull; {selectedSub.fileName}
            </p>

            <form onSubmit={handleGrade} className="space-y-4 text-sm pt-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Marks Awarded (out of 100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={marksInput}
                  onChange={(e) => setMarksInput(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Instructor Feedback & Review Comments
                </label>
                <textarea
                  rows={4}
                  required
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  placeholder="Provide constructive feedback on code structure, architecture, and improvements..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSub(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-semibold hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
                >
                  Save & Publish Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

