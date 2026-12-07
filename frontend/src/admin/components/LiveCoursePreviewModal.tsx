import React from 'react';
import { X, Sparkles, ExternalLink, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CourseCardData, JobRoleCourseCard } from '../../components/JobRoleCourseCard';

interface LiveCoursePreviewModalProps {
  isOpen: boolean;
  course: CourseCardData | null;
  onClose: () => void;
  onEdit?: (course: CourseCardData) => void;
  onNavigateToStudentView?: (slug: string) => void;
}

export const LiveCoursePreviewModal: React.FC<LiveCoursePreviewModalProps> = ({
  isOpen,
  course,
  onClose,
  onEdit,
  onNavigateToStudentView,
}) => {
  if (!isOpen || !course) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-lime-500/20 text-lime-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                Student Portal Live Card Preview
              </h3>
              <p className="text-[11px] text-slate-400">
                This is the exact visual presentation students see in the Explore Job Roles catalog.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Container simulating the student portal white background */}
        <div className="p-8 bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
          <div className="w-full max-w-sm">
            <JobRoleCourseCard
              course={course}
              isAdmin={false}
              onNavigate={(slug) => {
                if (onNavigateToStudentView) {
                  onNavigateToStudentView(slug);
                }
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 p-4 flex items-center justify-between">
          <div className="text-xs text-gray-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-lime-600" />
            <span>Dimensions & styling match Student Portal 1:1</span>
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEdit(course);
                }}
                className="px-4 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Edit This Course
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
