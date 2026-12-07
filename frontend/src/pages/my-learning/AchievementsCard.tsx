import React, { useState } from 'react';
import { Trophy, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category?: string;
  unlocked: boolean;
  badgeName?: string;
  icon?: string;
}

interface AchievementsCardProps {
  achievements?: AchievementItem[];
  onViewAll?: () => void;
  onViewBadge?: (achievement: AchievementItem) => void;
}

export const AchievementsCard: React.FC<AchievementsCardProps> = ({
  achievements = [
    {
      id: 'ach-1',
      title: 'Course Champion',
      description: 'Complete 3 courses',
      category: 'Courses',
      unlocked: true,
      badgeName: 'Course Champion',
    },
    {
      id: 'ach-2',
      title: 'First Lesson Completed',
      description: 'Complete your first lesson',
      category: 'Lessons',
      unlocked: true,
      badgeName: 'Fast Starter',
    },
    {
      id: 'ach-3',
      title: '7-Day Learning Streak',
      description: 'Maintain a 7-day study streak',
      category: 'Streak',
      unlocked: false,
      badgeName: 'Streak Master',
    },
    {
      id: 'ach-4',
      title: '10 Hours Learning',
      description: 'Spend 10+ hours learning',
      category: 'Time',
      unlocked: true,
      badgeName: 'Dedicated Scholar',
    },
    {
      id: 'ach-5',
      title: '5 Lessons Completed',
      description: 'Complete 5 learning lessons',
      category: 'Lessons',
      unlocked: true,
      badgeName: 'Steady Climber',
    },
  ],
  onViewAll,
  onViewBadge,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const current = achievements[currentIndex] || achievements[0];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : achievements.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < achievements.length - 1 ? prev + 1 : 0));
  };

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)] relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-100 text-[#D97706] flex items-center justify-center">
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-base font-extrabold text-[#111827] font-sans">
            Achievements
          </h3>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-[#6D28D9] hover:text-[#5B21B6] transition-colors flex items-center gap-1 cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Achievement Showcase with Carousel Controls */}
      <div className="relative my-auto flex items-center justify-between gap-2 py-1">
        {/* Left Arrow Button */}
        <button
          type="button"
          onClick={handlePrev}
          className="w-6 h-6 rounded-full bg-slate-50 hover:bg-purple-100 text-slate-500 hover:text-purple-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
          title="Previous Achievement"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {/* Content Body: Medal Icon + Details */}
        <div className="flex items-center gap-4 flex-1 justify-center min-w-0">
          {/* 3D Gold Ribbon Medal SVG Illustration */}
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-lg" fill="none">
              {/* Red Ribbon Tails */}
              <path d="M28 50L18 76L32 68L40 76L36 50H28Z" fill="#DC2626" />
              <path d="M52 50L62 76L48 68L40 76L44 50H52Z" fill="#B91C1C" />

              {/* Scalloped Gold Medal Outer Circle */}
              <circle cx="40" cy="36" r="26" fill="url(#goldRim)" />

              {/* Inner Shiny Gold Disk */}
              <circle cx="40" cy="36" r="21" fill="url(#goldDisk)" stroke="#D97706" strokeWidth="1.5" />

              {/* 5-Pointed Big Center Star */}
              <path
                d="M40 20L44.5 30L55 31.5L47.5 39L49.5 49.5L40 44L30.5 49.5L32.5 39L25 31.5L35.5 30L40 20Z"
                fill="#FFFFFF"
                opacity="0.95"
              />
              <path
                d="M40 23L43.5 31L51.5 32L45.5 38L47 46L40 42L33 46L34.5 38L28.5 32L36.5 31L40 23Z"
                fill="#FEF08A"
              />

              <defs>
                <linearGradient id="goldRim" x1="14" y1="10" x2="66" y2="62" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FCD34D" />
                  <stop offset="0.5" stopColor="#F59E0B" />
                  <stop offset="1" stopColor="#D97706" />
                </linearGradient>
                <linearGradient id="goldDisk" x1="19" y1="15" x2="61" y2="57" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FDE68A" />
                  <stop offset="0.6" stopColor="#FBBF24" />
                  <stop offset="1" stopColor="#B45309" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Details & Button */}
          <div className="space-y-1 text-left min-w-0">
            <h4 className="text-sm sm:text-base font-extrabold text-[#111827] truncate font-sans">
              {current.title}
            </h4>
            <p className="text-xs text-[#6B7280] font-medium leading-relaxed">
              {current.description}
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onViewBadge && onViewBadge(current)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#3B82F6] hover:from-[#6D28D9] hover:to-[#2563EB] text-white text-[11px] font-bold shadow-md hover:shadow-lg transition-all cursor-pointer group"
              >
                <span>View Badge</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Arrow Button */}
        <button
          type="button"
          onClick={handleNext}
          className="w-6 h-6 rounded-full bg-slate-50 hover:bg-purple-100 text-slate-500 hover:text-purple-700 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
          title="Next Achievement"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
