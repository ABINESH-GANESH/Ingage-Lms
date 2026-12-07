import React from 'react';
import {
  BookOpen,
  Clock,
  Trophy,
  Crown,
  Star,
  Camera,
  Pencil,
  Eye,
  Mail,
  MapPin,
  Phone,
  Briefcase,
  Sparkles,
  Award,
  FolderGit2,
} from 'lucide-react';
import { getAccessibleImageUrl } from '../../api/authApi';
import { ProfileDto } from '../../api/profileApi';

interface StudentProfileSidebarProps {
  user: {
    name: string;
    role?: string;
    email?: string;
    phone?: string;
    location?: string;
    avatar?: string;
    education?: string;
    department?: string;
    xp: number;
    level: number;
    learningHours: number;
    currentStreak: number;
    achievementsCount: number;
    enrolledCoursesCount?: number;
  };
  profile?: ProfileDto | null;
  onNavigate?: (path: string) => void;
  onChangePhoto?: () => void;
  onEditProfile?: () => void;
  onViewPublicProfile?: () => void;
  onOpenProfileTab?: () => void;
}

export const StudentProfileSidebar: React.FC<StudentProfileSidebarProps> = ({
  user,
  profile,
  onNavigate,
  onChangePhoto,
  onEditProfile,
  onViewPublicProfile,
  onOpenProfileTab,
}) => {
  const rawAvatar =
    profile?.personalInfo?.profileImage || profile?.avatar || user.avatar || '';
  const avatarUrl = rawAvatar
    ? getAccessibleImageUrl(rawAvatar)
    : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';

  const displayName =
    profile?.personalInfo?.fullName || user.name || 'InGage Member';
  const displayEmail = profile?.personalInfo?.email || user.email || '';
  const displayPhone = profile?.personalInfo?.phone || user.phone || '';
  const displayLocation = profile?.personalInfo?.location || user.location || '';
  const displayRole =
    (profile?.role || user.role || 'student').toUpperCase();
  const targetRole = profile?.careerGoal?.targetJobRole || '';
  const isOpenToWork = Boolean(profile?.careerGoal?.openToWork);

  const primaryEdu = profile?.education?.[0];
  const educationDisplay = primaryEdu?.degree
    ? `${primaryEdu.degree}${primaryEdu.institution ? ` • ${primaryEdu.institution}` : ''}`
    : user.education || user.department || 'Profile setup in progress';

  const completionPct = profile?.profileCompletionPercentage ?? 0;
  const projectsCount =
    profile?.summary?.projectsCount ?? profile?.projects?.length ?? 0;
  const certificatesCount = profile?.summary?.certificatesCount ?? 0;
  const enrolledCount =
    profile?.summary?.totalCoursesEnrolled ?? user.enrolledCoursesCount ?? 0;
  const learningHours =
    profile?.summary?.learningHours ?? user.learningHours ?? 0;

  return (
    <aside className="w-full lg:w-[290px] xl:w-[310px] shrink-0 flex flex-col gap-5">
      {/* Profile Info Glass Card */}
      <div className="bg-white/95 backdrop-blur-xl rounded-[28px] p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] flex flex-col items-center text-center relative overflow-hidden transition-all duration-300 hover:shadow-[0_15px_35px_rgba(80,70,180,0.1)]">
        {/* Subtle Top Ambient Glow */}
        <div className="absolute -top-16 -left-16 w-36 h-36 bg-purple-300/30 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-indigo-300/30 rounded-full blur-2xl pointer-events-none" />

        {/* Avatar with Camera Overlay & Online Dot */}
        <div className="relative mt-1 mb-3 group">
          <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-purple-400 via-indigo-300 to-blue-400 shadow-md">
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-full h-full rounded-full object-cover border-2 border-white"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80';
              }}
            />
          </div>

          {onChangePhoto && (
            <button
              type="button"
              onClick={onChangePhoto}
              className="absolute -top-1 -left-1 w-8 h-8 rounded-full bg-slate-900 hover:bg-purple-700 text-white border-2 border-white shadow-md flex items-center justify-center transition-all cursor-pointer hover:scale-105"
              title="Change Profile Photo"
              aria-label="Change Profile Photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Active status indicator dot */}
          <span
            className="absolute bottom-1 right-2 w-4 h-4 rounded-full bg-[#10B981] border-2 border-white shadow-xs"
            title="Online"
          />
        </div>

        {/* Role & Open-to-Work Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/70">
            {displayRole}
          </span>
          {isOpenToWork && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Open to Work
            </span>
          )}
        </div>

        {/* Name & Education / Target Role */}
        <h2 className="text-xl font-extrabold text-[#111827] tracking-tight font-sans">
          {displayName}
        </h2>
        {targetRole && (
          <p className="text-xs font-bold text-purple-700 mt-0.5 inline-flex items-center gap-1">
            <Briefcase className="w-3 h-3" />
            <span>{targetRole}</span>
          </p>
        )}
        <p className="text-xs text-[#6B7280] font-medium mt-0.5 line-clamp-2">
          {educationDisplay}
        </p>

        {/* Contact & Location Details */}
        {(displayEmail || displayLocation || displayPhone) && (
          <div className="w-full mt-3 pt-3 border-t border-purple-100/70 space-y-1.5 text-left text-[11px] text-gray-600">
            {displayEmail && (
              <div className="flex items-center gap-2 truncate">
                <Mail className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span className="truncate">{displayEmail}</span>
              </div>
            )}
            {displayPhone && (
              <div className="flex items-center gap-2 truncate">
                <Phone className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="truncate">{displayPhone}</span>
              </div>
            )}
            {displayLocation && (
              <div className="flex items-center gap-2 truncate">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{displayLocation}</span>
              </div>
            )}
          </div>
        )}

        {/* Dynamic Profile Completion Bar */}
        <button
          type="button"
          onClick={() => (onOpenProfileTab ? onOpenProfileTab() : onEditProfile?.())}
          className="w-full mt-4 p-3 rounded-2xl bg-gradient-to-r from-purple-50/90 to-lime-50/80 border border-purple-100/80 text-left hover:border-purple-300 transition-all cursor-pointer group"
          title="Update profile sections to increase completion"
        >
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-gray-800 inline-flex items-center gap-1 group-hover:text-purple-700">
              <Sparkles className="w-3.5 h-3.5 text-[#8DB600]" />
              Profile Completion
            </span>
            <span className="text-purple-700 font-extrabold">{completionPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white border border-purple-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-500 to-[#8DB600] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, completionPct))}%` }}
            />
          </div>
          <p className="text-[10px] text-gray-500 font-medium mt-1.5">
            {completionPct >= 100
              ? 'All 7 profile sections complete!'
              : `${profile?.missingSections?.length ?? 7} section(s) remaining • Click to update`}
          </p>
        </button>

        {/* Quick Profile Action Buttons */}
        <div className="w-full grid grid-cols-2 gap-2 mt-3">
          {onEditProfile && (
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
          {onViewPublicProfile && (
            <button
              type="button"
              onClick={onViewPublicProfile}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-purple-600" />
              <span>Public View</span>
            </button>
          )}
        </div>

        {/* Level Badge & XP */}
        <div className="mt-4 flex items-center justify-center gap-3 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-purple-500/15 via-indigo-500/15 to-blue-500/15 border border-purple-500/25 text-[#6D28D9] text-xs font-bold shadow-2xs">
            <Star className="w-3.5 h-3.5 fill-[#8B5CF6] text-[#8B5CF6]" />
            <span>Level {user.level || 1}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#1F2937]">
            <Crown className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
            <span>{(user.xp || 0).toLocaleString()} XP</span>
          </div>
        </div>

        {/* Divider */}
        <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-purple-100 to-transparent my-4" />

        {/* Stats List */}
        <div className="w-full space-y-2.5 text-left">
          <div className="flex items-center gap-3.5 p-2 rounded-2xl hover:bg-purple-50/50 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#7C3AED] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#111827] font-sans">
                {enrolledCount}
              </div>
              <div className="text-[11px] text-[#6B7280] font-medium">Courses Enrolled</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-2 rounded-2xl hover:bg-blue-50/50 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#2563EB] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#111827] font-sans">
                {learningHours} hrs
              </div>
              <div className="text-[11px] text-[#6B7280] font-medium">Learning Time</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-2 rounded-2xl hover:bg-amber-50/50 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-[#D97706] flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#111827] font-sans">
                {user.achievementsCount || 0}
              </div>
              <div className="text-[11px] text-[#6B7280] font-medium">Achievements</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-gray-900">{certificatesCount}</div>
                <div className="text-[10px] text-gray-500 truncate">Certificates</div>
              </div>
            </div>
            <div className="p-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-gray-900">{projectsCount}</div>
                <div className="text-[10px] text-gray-500 truncate">Projects</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Motivational Quote Card with 3D Rocket */}
      <div
        onClick={() => onNavigate && onNavigate('/roles')}
        className="relative rounded-[28px] p-5 bg-gradient-to-br from-[#E0E7FF] via-[#E8EAFF] to-[#EDE9FE] border border-white/70 shadow-sm overflow-hidden flex items-center justify-between min-h-[110px] cursor-pointer hover:shadow-md transition-shadow"
      >
        <div className="absolute -bottom-6 -left-6 w-28 h-28 bg-white/40 rounded-full blur-xl pointer-events-none" />
        <div className="absolute top-2 right-8 w-20 h-20 bg-purple-200/50 rounded-full blur-lg pointer-events-none" />

        <div className="relative z-10 max-w-[155px]">
          <span className="text-xl font-serif text-[#6366F1] font-black leading-none block select-none">“</span>
          <p className="text-xs font-black text-[#3730A3] tracking-tight leading-snug">
            Keep Learning, Keep Growing!
          </p>
          <span className="text-xl font-serif text-[#6366F1] font-black leading-none block select-none text-right">”</span>
        </div>

        <div className="relative z-10 w-16 h-16 shrink-0 flex items-center justify-center transform rotate-12 hover:rotate-6 hover:scale-110 transition-transform">
          <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-md" fill="none">
            <path
              d="M32 4C23 12 18 25 18 36C18 43 23 48 32 48C41 48 46 43 46 36C46 25 41 12 32 4Z"
              fill="url(#rocketBody)"
            />
            <path d="M32 4C27 10 24 18 24 22H40C40 18 37 10 32 4Z" fill="#EC4899" />
            <circle cx="32" cy="28" r="6" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="30" cy="26" r="2" fill="#FFFFFF" />
            <path d="M18 36L10 44L18 45V36Z" fill="#8B5CF6" />
            <path d="M46 36L54 44L46 45V36Z" fill="#8B5CF6" />
            <path d="M26 48L32 60L38 48H26Z" fill="#F59E0B" />
            <path d="M28 48L32 56L36 48H28Z" fill="#EF4444" />
            <defs>
              <linearGradient id="rocketBody" x1="18" y1="4" x2="46" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFFFFF" />
                <stop offset="0.5" stopColor="#EEF2FF" />
                <stop offset="1" stopColor="#C7D2FE" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    </aside>
  );
};
