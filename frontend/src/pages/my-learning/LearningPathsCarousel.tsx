import React, { useState } from 'react';
import { Layers, ArrowRight, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';

export interface LearningPathItem {
  id: string;
  title: string;
  slug: string;
  progressPercentage: number;
  points: number;
  thumbnail?: string;
  iconType?: 'cpp' | 'arvr' | '3d' | 'general';
}

interface LearningPathsCarouselProps {
  paths?: LearningPathItem[];
  onViewAll?: () => void;
  onOpenPath?: (slug: string) => void;
}

export const LearningPathsCarousel: React.FC<LearningPathsCarouselProps> = ({
  paths = [],
  onViewAll,
  onOpenPath,
}) => {
  // Default paths matching the reference image if none provided
  const displayPaths: LearningPathItem[] =
    paths.length > 0
      ? paths
      : [
          {
            id: 'lp-1',
            title: 'C++',
            slug: 'c-plus-plus',
            progressPercentage: 33,
            points: 240,
            iconType: 'cpp',
          },
          {
            id: 'lp-2',
            title: 'AR/VR',
            slug: 'ar-vr',
            progressPercentage: 18,
            points: 705,
            iconType: 'arvr',
          },
          {
            id: 'lp-3',
            title: '3D Modelling',
            slug: '3d-modelling',
            progressPercentage: 0,
            points: 185,
            iconType: '3d',
          },
        ];

  const [startIndex, setStartIndex] = useState(0);

  const handlePrev = () => {
    setStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => Math.min(Math.max(0, displayPaths.length - 3), prev + 1));
  };

  // Render 3D / custom icon
  const renderPathIcon = (type?: string) => {
    switch (type) {
      case 'cpp':
        return (
          <div className="w-14 h-14 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md" fill="none">
              {/* Hexagon Base */}
              <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" fill="#2563EB" />
              <polygon points="32,7 53,19 53,45 32,57 11,45 11,19" fill="#1D4ED8" />
              {/* C++ Symbol */}
              <text x="18" y="38" fill="#FFFFFF" fontSize="22" fontWeight="bold" fontFamily="sans-serif">
                C
              </text>
              <text x="35" y="30" fill="#93C5FD" fontSize="14" fontWeight="black" fontFamily="sans-serif">
                ++
              </text>
            </svg>
          </div>
        );
      case 'arvr':
        return (
          <div className="w-14 h-14 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-13 h-13 drop-shadow-md" fill="none">
              {/* VR Headset Body */}
              <rect x="8" y="20" width="48" height="26" rx="8" fill="#1E1B4B" stroke="#4338CA" strokeWidth="2" />
              {/* Visor Screen */}
              <rect x="14" y="24" width="36" height="18" rx="5" fill="#3B82F6" opacity="0.8" />
              <line x1="20" y1="28" x2="30" y2="28" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
              {/* Headband */}
              <path d="M8 28C4 28 2 31 2 33C2 35 4 38 8 38" stroke="#312E81" strokeWidth="3" strokeLinecap="round" />
              <path d="M56 28C60 28 62 31 62 33C62 35 60 38 56 38" stroke="#312E81" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        );
      case '3d':
        return (
          <div className="w-14 h-14 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-md" fill="none">
              {/* 3D Isometric Cube */}
              <path d="M32 6L54 18V42L32 54L10 42V18L32 6Z" fill="#38BDF8" opacity="0.9" />
              <path d="M32 6L54 18L32 30L10 18L32 6Z" fill="#7DD3FC" />
              <path d="M32 30V54L10 42V18L32 30Z" fill="#0284C7" />
              <path d="M32 30L54 18V42L32 54V30Z" fill="#0369A1" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
            <Layers className="w-7 h-7" />
          </div>
        );
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[28px] p-5 sm:p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col justify-between transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)] relative">
      {/* Header with Title and View All */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-purple-100 text-[#7C3AED] flex items-center justify-center">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-base font-extrabold text-[#111827] font-sans">
            Your Learning Paths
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

      {/* Cards Grid / Carousel with Prev/Next Controls */}
      <div className="relative my-auto">
        {/* Navigation Arrow Left */}
        {displayPaths.length > 3 && (
          <button
            type="button"
            onClick={handlePrev}
            disabled={startIndex === 0}
            className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {displayPaths.slice(startIndex, startIndex + 3).map((item) => (
            <div
              key={item.id}
              onClick={() => onOpenPath && onOpenPath(item.slug)}
              className="group bg-[#F8FAFC] hover:bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-100 hover:border-purple-200 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              {/* Top: Icon Illustration */}
              <div className="h-16 flex items-center justify-center my-1 group-hover:scale-105 transition-transform">
                {renderPathIcon(item.iconType)}
              </div>

              {/* Title */}
              <h4 className="text-xs sm:text-sm font-bold text-center text-[#1F2937] group-hover:text-[#6D28D9] transition-colors truncate mt-1">
                {item.title}
              </h4>

              {/* Progress Bar + % */}
              <div className="mt-2.5 space-y-1">
                <div className="flex items-center justify-end">
                  <span className="text-[10px] font-bold text-[#6B7280]">
                    {item.progressPercentage}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#E5E7EB] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(100, item.progressPercentage))}%` }}
                  />
                </div>
              </div>

              {/* Bottom Row: Points + Arrow */}
              <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 text-xs">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                  <Trophy className="w-3 h-3 text-amber-500 fill-amber-400" />
                  <span>{item.points} pts</span>
                </span>
                <span className="w-5 h-5 rounded-full bg-white group-hover:bg-[#6D28D9] text-[#9CA3AF] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrow Right */}
        {displayPaths.length > 3 && (
          <button
            type="button"
            onClick={handleNext}
            disabled={startIndex >= displayPaths.length - 3}
            className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white shadow-md border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
