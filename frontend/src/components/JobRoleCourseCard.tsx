import React, { useState } from 'react';
import {
  Laptop,
  Palette,
  Shield,
  BarChart3,
  Database,
  TrendingUp,
  Briefcase,
  Layers,
  ArrowRight,
  Clock,
  Edit2,
  Eye,
  CheckCircle2,
  XCircle,
  EyeOff,
  UploadCloud,
  Lock,
  Sparkles,
  BookOpen,
  Trash2
} from 'lucide-react';
import { getAccessibleImageUrl } from '../api/authApi';

export interface CourseCardData {
  id: string | number;
  _id?: string | number;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category?: string;
  imageUrl?: string;
  thumbnail?: string;
  imagePublicId?: string;
  iconName?: string;
  icon?: string;
  difficultyLevel?: string;
  level?: string;
  durationMonths?: number;
  duration?: string;
  minimumSalary?: number;
  maximumSalary?: number;
  salaryMin?: number;
  salaryMax?: number;
  salary?: { min?: number; max?: number; formatted?: string; currency?: string };
  jobOpenings?: number | string;
  moduleCount?: number;
  modulesCount?: number;
  totalLessons?: number;
  trending?: boolean;
  popular?: boolean;
  featured?: boolean;
  status?: 'PUBLISHED' | 'DRAFT' | 'UNPUBLISHED' | 'ARCHIVED' | string;
  published?: boolean;
  price?: number;
  offerPrice?: number;
  discountPrice?: number;
  learningOutcomes?: string[];
  skills?: string[];
  publishedAt?: string;
  updatedAt?: string;
  modelType?: 'career' | 'course';
}

export interface JobRoleCourseCardProps {
  course: CourseCardData;
  onNavigate?: (slug: string) => void;
  // Admin-specific actions (does not distort the student card design)
  isAdmin?: boolean;
  hideStudentFooter?: boolean;
  onEdit?: (course: CourseCardData) => void;
  onPreview?: (course: CourseCardData) => void;
  onTogglePublish?: (course: CourseCardData) => void;
  onDelete?: (course: CourseCardData) => void;
  onManageJobs?: (course: CourseCardData) => void;
}

export function getRoleCardIcon(iconName?: string) {
  const name = String(iconName || '').toLowerCase();
  if (name.includes('chart') || name.includes('bar') || name.includes('data')) {
    return <BarChart3 className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('database') || name.includes('sql') || name.includes('cloud')) {
    return <Database className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('trend') || name.includes('growth')) {
    return <TrendingUp className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('palette') || name.includes('design') || name.includes('ui') || name.includes('ux') || name.includes('art')) {
    return <Palette className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('shield') || name.includes('security') || name.includes('cyber') || name.includes('lock')) {
    return <Shield className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('briefcase') || name.includes('business') || name.includes('product')) {
    return <Briefcase className="w-5 h-5 text-[#8DB600]" />;
  }
  if (name.includes('layer') || name.includes('stack')) {
    return <Layers className="w-5 h-5 text-[#8DB600]" />;
  }
  return <Laptop className="w-5 h-5 text-[#8DB600]" />;
}

export const JobRoleCourseCard: React.FC<JobRoleCourseCardProps> = ({
  course,
  onNavigate,
  isAdmin = false,
  hideStudentFooter = false,
  onEdit,
  onPreview,
  onTogglePublish,
  onDelete,
  onManageJobs,
}) => {
  const [imageError, setImageError] = useState(false);

  // Compute normalized salary
  const minSal =
    course.minimumSalary !== undefined
      ? course.minimumSalary
      : course.salaryMin !== undefined
      ? course.salaryMin
      : course.salary?.min !== undefined
      ? course.salary.min
      : 600000;

  const maxSal =
    course.maximumSalary !== undefined
      ? course.maximumSalary
      : course.salaryMax !== undefined
      ? course.salaryMax
      : course.salary?.max !== undefined
      ? course.salary.max
      : 1200000;

  const salaryDisplay =
    minSal === maxSal ? `₹${minSal} LPA` : `₹${minSal}–${maxSal} LPA`;

  // Compute normalized job openings
  const rawOpenings = course.jobOpenings;
  const openingsDisplay =
    typeof rawOpenings === 'number'
      ? `${rawOpenings}+`
      : rawOpenings
      ? String(rawOpenings).endsWith('+')
        ? String(rawOpenings)
        : `${rawOpenings}+`
      : '15+';

  // Compute normalized level
  const levelDisplay =
    course.difficultyLevel || course.level || 'Intermediate';

  // Compute duration
  const durationDisplay =
    course.durationMonths !== undefined
      ? `${course.durationMonths} months`
      : course.duration || '6 months';

  // Compute modules count
  const moduleCountDisplay =
    course.moduleCount || course.modulesCount || course.totalLessons || 10;

  // Compute thumbnail URL
  const imageSource = course.imageUrl || course.thumbnail;
  const resolvedImageUrl = imageSource
    ? getAccessibleImageUrl(imageSource)
    : 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60';

  // Status computation for Admin
  const isPublished =
    course.published !== false &&
    course.status !== 'DRAFT' &&
    course.status !== 'UNPUBLISHED' &&
    course.status !== 'ARCHIVED';

  const statusLabel = course.status
    ? course.status.toUpperCase()
    : isPublished
    ? 'PUBLISHED'
    : 'DRAFT';

  const handleCardClick = () => {
    if (isAdmin) {
      if (onEdit) onEdit(course);
      return;
    }
    if (onNavigate) {
      onNavigate(course.slug);
    }
  };

  return (
    <div
      data-testid={`job-role-card-${course.id || course.slug}`}
      onClick={handleCardClick}
      className={`domain-card group bg-white rounded-2xl border border-gray-200 hover:border-lime-500 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between cursor-pointer relative h-full ${
        isAdmin ? 'ring-1 ring-black/5' : ''
      }`}
    >
      <div>
        {/* Thumbnail Container */}
        <div className="relative h-48 w-full overflow-hidden bg-gray-100">
          {!imageError ? (
            <img
              src={resolvedImageUrl}
              alt={course.title}
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-lime-50 to-emerald-100 text-lime-700">
              <BookOpen className="w-12 h-12 mb-2 opacity-60" />
              <span className="text-xs font-bold uppercase tracking-wider">
                {course.category || 'Career Compass'}
              </span>
            </div>
          )}

          {/* Top-Right Badges & Actions */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {(course.trending || course.popular) && (
              <div className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm pointer-events-none">
                <TrendingUp className="w-3 h-3" />
                <span>Trending</span>
              </div>
            )}
            {isAdmin && onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(course);
                }}
                className="w-8 h-8 rounded-xl bg-white/95 hover:bg-red-600 text-gray-500 hover:text-white flex items-center justify-center shadow-md border border-gray-200/90 hover:border-red-600 transition-all cursor-pointer backdrop-blur-xs group/btn"
                title="Delete Course Permanently"
              >
                <Trash2 className="w-4 h-4 transition-transform group-hover/btn:scale-110" />
              </button>
            )}
          </div>

          {/* Admin Status Pill (Top Left for Admin) */}
          {isAdmin && (
            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-xs flex items-center gap-1 border backdrop-blur-md ${
                  statusLabel === 'PUBLISHED'
                    ? 'bg-emerald-600/90 text-white border-emerald-500'
                    : statusLabel === 'DRAFT'
                    ? 'bg-amber-500/90 text-white border-amber-400'
                    : 'bg-slate-700/90 text-white border-slate-600'
                }`}
              >
                {statusLabel === 'PUBLISHED' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : statusLabel === 'DRAFT' ? (
                  <Clock className="w-3 h-3" />
                ) : (
                  <EyeOff className="w-3 h-3" />
                )}
                <span>{statusLabel}</span>
              </span>
            </div>
          )}

          {/* Floating Category Icon (Bottom Left of Thumbnail) */}
          <div className="absolute bottom-3 left-4 w-11 h-11 rounded-xl bg-white shadow-md border border-gray-100 flex items-center justify-center z-10 group-hover:scale-105 transition-transform">
            {getRoleCardIcon(course.iconName || course.icon || course.category)}
          </div>
        </div>

        {/* Content Body */}
        <div className={`p-6 flex-1 flex flex-col justify-between ${hideStudentFooter && !isAdmin ? 'pb-6' : ''}`}>
          <div>
            <h3 className="text-xl font-bold text-slate-900 group-hover:text-[#8DB600] transition-colors line-clamp-1">
              {course.title}
            </h3>
            <p className="mt-2 text-sm text-gray-500 line-clamp-2 leading-relaxed">
              {course.description || course.shortDescription}
            </p>

            {/* Tags: Level + Duration */}
            <div className="mt-4 flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-md text-xs font-semibold ${
                  levelDisplay.toLowerCase().includes('beginner')
                    ? 'bg-lime-50 text-[#5B7A00]'
                    : levelDisplay.toLowerCase().includes('intermediate')
                    ? 'bg-blue-50 text-[#143B7D]'
                    : 'bg-slate-100 text-slate-900'
                }`}
              >
                {levelDisplay}
              </span>
              <span className="text-xs text-gray-500 font-medium">
                ⏱ {durationDisplay}
              </span>
            </div>

            {/* Stats Metrics: Avg. Salary + Job Openings */}
            <div className="mt-5 pt-4 border-t border-gray-100 space-y-1.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-xs font-medium">Avg. Salary</span>
                <span className="font-bold text-[#143B7D] text-sm">
                  {salaryDisplay}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-xs font-medium">Job Openings</span>
                <span className="font-bold text-slate-900 text-sm">{openingsDisplay}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer / Action Area */}
      {isAdmin ? (
        <div className="px-6 pb-5 pt-3 border-t border-gray-100">
          <div
            onClick={(e) => e.stopPropagation()}
            className="space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
              <span>{moduleCountDisplay} modules</span>
              <span className="text-[11px] font-semibold text-gray-400">
                {course.category}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onEdit && onEdit(course)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-lime-600 hover:bg-lime-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                title="Edit Course Information & Thumbnail"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Course</span>
              </button>

              <button
                type="button"
                onClick={() => onPreview && onPreview(course)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors cursor-pointer"
                title="Live Student Preview"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            {/* Related Jobs & Eligibility Milestone Management */}
            <button
              type="button"
              onClick={() => onManageJobs && onManageJobs(course)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              title="Manage Course-Related Job Opportunities & Milestone Eligibility"
            >
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              <span>Related Jobs & Eligibility</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onTogglePublish && onTogglePublish(course)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors border cursor-pointer ${
                  isPublished
                    ? 'border-gray-200 text-gray-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {isPublished ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Unpublish</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Publish Course</span>
                  </>
                )}
              </button>

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(course)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:shadow-xs shrink-0"
                  title="Delete Course Permanently"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : !hideStudentFooter ? (
        <div className="px-6 pb-5 pt-3 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{moduleCountDisplay} modules</span>
            <ArrowRight className="w-4 h-4 text-[#8DB600] group-hover:translate-x-1.5 transition-transform" />
          </div>
        </div>
      ) : null}
    </div>
  );
};
