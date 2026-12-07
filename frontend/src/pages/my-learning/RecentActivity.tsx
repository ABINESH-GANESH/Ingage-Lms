import React from 'react';
import { Zap, ArrowRight, CheckCircle2, PlayCircle, Award, Video } from 'lucide-react';

export interface RecentActivityItem {
  id: string;
  type?: string;
  iconColor?: string;
  text: string;
  timestamp: string;
}

interface RecentActivityProps {
  activities?: RecentActivityItem[];
  onViewAll?: () => void;
}

export const RecentActivity: React.FC<RecentActivityProps> = ({
  activities = [
    {
      id: 'rec-1',
      type: 'COMPLETED',
      iconColor: 'emerald',
      text: 'Completed: React JS - Basics',
      timestamp: '2 hours ago',
    },
    {
      id: 'rec-2',
      type: 'STARTED',
      iconColor: 'blue',
      text: 'Started: Python for Data Science',
      timestamp: '1 day ago',
    },
    {
      id: 'rec-3',
      type: 'XP',
      iconColor: 'amber',
      text: 'Earned 50 XP',
      timestamp: '1 day ago',
    },
    {
      id: 'rec-4',
      type: 'WATCHED',
      iconColor: 'purple',
      text: 'Watched: Cloud Computing Basics',
      timestamp: '2 days ago',
    },
  ],
  onViewAll,
}) => {
  const renderActivityIcon = (type?: string, color?: string) => {
    switch (type) {
      case 'COMPLETED':
        return (
          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        );
      case 'STARTED':
        return (
          <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <PlayCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        );
      case 'XP':
        return (
          <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        );
      case 'WATCHED':
      default:
        return (
          <div className="w-5 h-5 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Video className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        );
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)]">
      {/* Header with Title and View All */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-purple-100 text-[#7C3AED] flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 fill-[#7C3AED]" />
          </div>
          <h3 className="text-base font-extrabold text-[#111827] font-sans">
            Recent Activity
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

      {/* Activity Timeline Items */}
      <div className="space-y-3.5 my-auto">
        {activities.slice(0, 4).map((act) => (
          <div key={act.id} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              {renderActivityIcon(act.type, act.iconColor)}
              <span className="font-bold text-[#1F2937] truncate">
                {act.text}
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#9CA3AF] shrink-0 font-sans">
              {act.timestamp}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
