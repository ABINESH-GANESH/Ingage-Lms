import React, { useState, useEffect, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DayStat {
  day: string;
  date?: string;
  minutes: number;
  isSelected?: boolean;
}

export interface WeeklyStatsByRange {
  'this-week': DayStat[];
  'last-week': DayStat[];
  'this-month': DayStat[];
}

interface WeeklyLearningStatsProps {
  stats?: DayStat[];
  statsByRange?: WeeklyStatsByRange;
}

const EMPTY_WEEK: DayStat[] = [
  { day: 'Mon', minutes: 0 },
  { day: 'Tue', minutes: 0 },
  { day: 'Wed', minutes: 0 },
  { day: 'Thu', minutes: 0 },
  { day: 'Fri', minutes: 0 },
  { day: 'Sat', minutes: 0 },
  { day: 'Sun', minutes: 0 },
];

export const WeeklyLearningStats: React.FC<WeeklyLearningStatsProps> = ({
  stats,
  statsByRange,
}) => {
  const [selectedRange, setSelectedRange] = useState<'this-week' | 'last-week' | 'this-month'>('this-week');

  const activeStats: DayStat[] = useMemo(() => {
    if (statsByRange?.[selectedRange] && statsByRange[selectedRange].length > 0) {
      return statsByRange[selectedRange];
    }
    if (selectedRange === 'this-week' && stats && stats.length > 0) {
      return stats;
    }
    if (selectedRange === 'this-month') {
      return [
        { day: 'Wk 1', minutes: 0 },
        { day: 'Wk 2', minutes: 0 },
        { day: 'Wk 3', minutes: 0 },
        { day: 'Wk 4', minutes: 0 },
      ];
    }
    return EMPTY_WEEK;
  }, [statsByRange, stats, selectedRange]);

  const defaultSelectedIdx = useMemo(() => {
    const flagged = activeStats.findIndex((s) => s.isSelected);
    if (flagged >= 0) return flagged;
    let bestIdx = 0;
    let bestVal = -1;
    activeStats.forEach((s, idx) => {
      if (s.minutes > bestVal) {
        bestVal = s.minutes;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [activeStats]);

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(defaultSelectedIdx);

  useEffect(() => {
    setSelectedDayIndex(defaultSelectedIdx);
  }, [selectedRange, defaultSelectedIdx]);

  const maxMinutes = Math.max(...activeStats.map((s) => s.minutes), 30);
  const totalMinutes = activeStats.reduce((sum, s) => sum + (s.minutes || 0), 0);
  const totalLabel =
    totalMinutes >= 60
      ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
      : `${totalMinutes} min`;

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)]">
      {/* Header with Dropdown */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-base font-extrabold text-[#111827] font-sans">
            Learning Stats
          </h3>
          <p className="text-[11px] font-semibold text-[#6B7280] mt-0.5">
            Active Total: <span className="text-[#6D28D9] font-extrabold">{totalLabel}</span>
          </p>
        </div>

        {/* Timeframe Dropdown */}
        <div className="relative inline-block">
          <select
            value={selectedRange}
            onChange={(e) => setSelectedRange(e.target.value as 'this-week' | 'last-week' | 'this-month')}
            className="appearance-none bg-[#F8FAFC] hover:bg-purple-50/70 border border-slate-200/80 rounded-xl px-3 py-1 pr-7 text-xs font-bold text-[#4B5563] cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-2xs"
          >
            <option value="this-week">This Week</option>
            <option value="last-week">Last Week</option>
            <option value="this-month">This Month</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] absolute right-2 top-2 pointer-events-none" />
        </div>
      </div>

      {/* Bar Chart Container */}
      <div className="pt-8 pb-1 my-auto">
        <div className="flex items-end justify-between gap-2 sm:gap-3 h-36 px-1">
          {activeStats.map((stat, idx) => {
            const isSelected = idx === selectedDayIndex;
            const heightPercent =
              stat.minutes <= 0
                ? 14
                : Math.max(24, Math.min(90, Math.round((stat.minutes / maxMinutes) * 88)));

            return (
              <div
                key={`${stat.day}-${idx}`}
                onClick={() => setSelectedDayIndex(idx)}
                className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
              >
                {/* Floating Tooltip Pill */}
                <div
                  className={`transition-all duration-300 mb-1.5 ${
                    isSelected
                      ? 'opacity-100 transform translate-y-0 scale-100'
                      : 'opacity-0 transform translate-y-1 scale-90 group-hover:opacity-100 group-hover:translate-y-0'
                  }`}
                >
                  <div className="relative bg-[#1E1B4B] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center justify-center">
                    <span>{stat.minutes} min</span>
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-[#1E1B4B]" />
                  </div>
                </div>

                {/* Vertical Bar */}
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full max-w-[20px] rounded-full transition-all duration-300 relative ${
                    isSelected
                      ? 'bg-gradient-to-t from-[#6366F1] via-[#7C3AED] to-[#A855F7] shadow-[0_4px_12px_rgba(124,58,237,0.4)]'
                      : stat.minutes > 0
                      ? 'bg-[#C7D2FE] group-hover:bg-[#A5B4FC]'
                      : 'bg-[#E0E7FE]/70 group-hover:bg-[#C7D2FE]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full border-2 border-white shadow-xs" />
                  )}
                </div>

                {/* Day Label */}
                <span
                  className={`text-[11px] font-bold mt-2 transition-colors ${
                    isSelected ? 'text-[#6D28D9]' : 'text-[#9CA3AF] group-hover:text-[#4B5563]'
                  }`}
                >
                  {stat.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
