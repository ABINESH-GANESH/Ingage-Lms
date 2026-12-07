import React from 'react';
import { ArrowRight, ChevronRight, Palette, Laptop, Rocket, FileText, CheckCircle2 } from 'lucide-react';

export interface HomeworkItem {
  id: string;
  title: string;
  status: string;
  statusColor: 'pink' | 'blue' | 'green' | 'red' | 'purple' | string;
  icon?: string;
  deadline?: string;
}

interface HomeworkCardProps {
  items: HomeworkItem[];
  onViewAll?: () => void;
  onItemClick?: (item: HomeworkItem) => void;
}

export const HomeworkCard: React.FC<HomeworkCardProps> = ({
  items = [],
  onViewAll,
  onItemClick,
}) => {
  // Render icon based on type
  const renderIcon = (iconName?: string) => {
    switch (iconName) {
      case 'palette':
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-100/80 text-amber-600 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
        );
      case 'laptop':
        return (
          <div className="w-8 h-8 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
            <Laptop className="w-4 h-4" />
          </div>
        );
      case 'rocket':
        return (
          <div className="w-8 h-8 rounded-xl bg-rose-100/80 text-rose-600 flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
        );
    }
  };

  // Status pill badge color
  const getBadgeStyle = (statusColor: string) => {
    switch (statusColor) {
      case 'pink':
        return 'bg-[#FFE8EC] text-[#E11D48] border-rose-200/60';
      case 'blue':
        return 'bg-[#E0F2FE] text-[#0284C7] border-sky-200/60';
      case 'green':
        return 'bg-[#DCFCE7] text-[#16A34A] border-emerald-200/60';
      case 'red':
        return 'bg-[#FEE2E2] text-[#DC2626] border-red-200/60';
      default:
        return 'bg-purple-100 text-purple-700 border-purple-200/60';
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-base font-extrabold text-[#111827] font-sans">
          Homework
        </h3>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-[#6D28D9] hover:text-[#5B21B6] transition-colors flex items-center gap-1 cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Assignment Items List */}
      <div className="space-y-2.5 my-auto">
        {items.slice(0, 3).map((item, idx) => (
          <div
            key={item.id || idx}
            onClick={() => onItemClick && onItemClick(item)}
            className="group flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-[#F8FAFC] hover:bg-purple-50/60 border border-slate-100/80 hover:border-purple-200/60 transition-all cursor-pointer shadow-2xs"
          >
            {/* Icon + Title */}
            <div className="flex items-center gap-3 min-w-0 pr-2">
              {renderIcon(item.icon)}
              <span className="text-xs sm:text-sm font-bold text-[#1F2937] group-hover:text-[#6D28D9] transition-colors truncate">
                {item.title}
              </span>
            </div>

            {/* Status Pill + Arrow */}
            <div className="flex items-center gap-2 shrink-0">
              {item.status && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shadow-2xs ${getBadgeStyle(
                    item.statusColor
                  )}`}
                >
                  {item.status}
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-[#6D28D9] group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
