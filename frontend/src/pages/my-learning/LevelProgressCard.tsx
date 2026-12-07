import React from 'react';
import { ArrowRight } from 'lucide-react';

interface LevelProgressCardProps {
  percentage: number;
  completedLessons: number;
  remainingLessons: number;
  onViewDetails?: () => void;
}

export const LevelProgressCard: React.FC<LevelProgressCardProps> = ({
  percentage = 92,
  completedLessons = 92,
  remainingLessons = 8,
  onViewDetails,
}) => {
  // SVG circular arc calculations
  const radius = 54;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] relative overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)]">
      {/* Background Soft Purple Wave */}
      <div className="absolute -bottom-8 -right-8 w-44 h-44 bg-purple-100/50 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-extrabold text-[#111827] font-sans">
          Level Progress
        </h3>
        <button
          type="button"
          onClick={onViewDetails}
          className="text-xs font-bold text-[#6D28D9] hover:text-[#5B21B6] transition-colors flex items-center gap-1 cursor-pointer"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body: Donut Chart on Left + Legend Breakdown on Right */}
      <div className="flex items-center justify-around gap-4 my-auto pt-4 pb-2">
        {/* Circular Progress Ring */}
        <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
            {/* Background Track Circle */}
            <circle
              cx="60"
              cy="60"
              r={normalizedRadius}
              stroke="#EDE9FE"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Progress Stroke with Gradient */}
            <circle
              cx="60"
              cy="60"
              r={normalizedRadius}
              stroke="url(#progressGradient)"
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              style={{
                strokeDashoffset,
                transition: 'stroke-dashoffset 1s ease-in-out',
                strokeLinecap: 'round',
              }}
              fill="transparent"
            />
            <defs>
              <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8B5CF6" />
                <stop offset="50%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-black text-[#111827] tracking-tight font-sans">
              {percentage}%
            </span>
            <span className="text-[10px] font-semibold text-[#6B7280] leading-none mt-0.5">
              Overall Progress
            </span>
          </div>
        </div>

        {/* Legend: Completed / Remaining */}
        <div className="space-y-3.5">
          {/* Completed */}
          <div className="flex items-start gap-2.5">
            <span className="w-3 h-3 rounded-full bg-[#8B5CF6] shrink-0 mt-0.5 shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
            <div>
              <div className="text-xs text-[#6B7280] font-medium leading-tight">Completed</div>
              <div className="text-sm font-extrabold text-[#111827] font-sans">
                {completedLessons} Lessons
              </div>
            </div>
          </div>

          {/* Remaining */}
          <div className="flex items-start gap-2.5">
            <span className="w-3 h-3 rounded-full bg-[#E5E7EB] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-[#6B7280] font-medium leading-tight">Remaining</div>
              <div className="text-sm font-bold text-[#6B7280] font-sans">
                {remainingLessons} Lessons
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
