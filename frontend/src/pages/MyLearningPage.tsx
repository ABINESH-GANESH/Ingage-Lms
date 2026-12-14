import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  RefreshCw,
  AlertCircle,
  RotateCcw,
  Award,
  X,
  CheckCircle2,
  LayoutDashboard,
  User as UserIcon,
  Compass,
  FolderGit2,
  Settings,
  Pencil,
  Sparkles,
  Briefcase,
  FileText,
  Linkedin,
  Github,
  Globe,
  Check,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyEnrollments } from '../store/slices/courseSlice';
import { logoutUserThunk } from '../store/slices/authSlice';
import {
  getLearningPaths,
  LearningPathSummaryDTO,
  LEARNING_UPDATED_EVENT,
  USAGE_UPDATED_EVENT,
  getStudentDashboardStats,
  StudentDashboardStatsDTO,
} from '../api/learningWorkflowApi';
import { ProfileDto, getMyProfile } from '../api/profileApi';
import { UserProfile } from '../types';

import { StudentProfileSidebar } from './my-learning/StudentProfileSidebar';
import { WelcomeBanner } from './my-learning/WelcomeBanner';
import { LevelProgressCard } from './my-learning/LevelProgressCard';
import { HomeworkCard } from './my-learning/HomeworkCard';
import { WeeklyLearningStats } from './my-learning/WeeklyLearningStats';
import { LearningPathsCarousel, LearningPathItem } from './my-learning/LearningPathsCarousel';
import { RecentActivity } from './my-learning/RecentActivity';
import { AchievementsCard, AchievementItem } from './my-learning/AchievementsCard';

import { CourseFilterTabs, CourseStatusFilter } from './my-learning/CourseFilterTabs';
import { CourseSearchBar } from './my-learning/CourseSearchBar';
import { EnrolledCourseCard } from './my-learning/EnrolledCourseCard';
import { LearningEmptyState } from './my-learning/LearningEmptyState';
import { NoSearchResults } from './my-learning/NoSearchResults';
import { LearningSkeleton } from './my-learning/LearningSkeleton';

import { ProfileCompletionCard } from './profile/ProfileCompletionCard';
import { PersonalInformation } from './profile/PersonalInformation';
import { EducationSection } from './profile/EducationSection';
import { CareerGoalSection } from './profile/CareerGoalSection';
import { SkillsSection } from './profile/SkillsSection';
import { ResumeSection } from './profile/ResumeSection';
import { CareerCompassProfileSection } from './profile/CareerCompassProfileSection';
import { StudentProjectsSection } from './profile/StudentProjectsSection';
import { CredentialEdgeProfileSection } from './profile/CredentialEdgeProfileSection';
import { StudentCertificatesSection } from './profile/StudentCertificatesSection';
import { AccountSettings } from './profile/AccountSettings';
import { FullEditProfileForm } from './profile/FullEditProfileForm';
import { ProfileImageModal } from './profile/ProfileImageModal';
import { PublicProfileModal } from './profile/PublicProfileModal';
import { EnrolledCourses } from './profile/EnrolledCourses';

export type MyLearningTab =
  | 'overview'
  | 'profile'
  | 'compass'
  | 'projects'
  | 'credentials'
  | 'settings';

interface MyLearningPageProps {
  onNavigate: (path: string, param?: string) => void;
  onShowToast?: (message: string, type?: 'success' | 'info' | 'error') => void;
  initialTab?: string;
  currentUser?: UserProfile | null;
  isAdminPortal?: boolean;
}

const mapTab = (tab?: string): MyLearningTab => {
  if (!tab) return 'overview';
  const t = tab.toLowerCase();
  if (t === 'profile' || t === 'personal' || t === 'education' || t === 'career' || t === 'skills' || t === 'resume') {
    return 'profile';
  }
  if (t === 'compass') return 'compass';
  if (t === 'projects') return 'projects';
  if (t === 'credentials' || t === 'certificates') return 'credentials';
  if (t === 'settings') return 'settings';
  return 'overview';
};

export function MyLearningPage({
  onNavigate,
  onShowToast,
  initialTab,
  currentUser: propUser,
  isAdminPortal = false,
}: MyLearningPageProps) {
  const dispatch = useAppDispatch();
  const { user: authUser } = useAppSelector((state) => state.auth);
  const activeUser = propUser || authUser;
  const {
    enrollments,
    enrollmentsLoading: loading,
    enrollmentsError: error,
  } = useAppSelector((state) => state.course);

  const [activeTab, setActiveTab] = useState<MyLearningTab>(mapTab(initialTab));
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isPublicModalOpen, setIsPublicModalOpen] = useState(false);

  const [currentFilter, setCurrentFilter] = useState<CourseStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [learningPaths, setLearningPaths] = useState<LearningPathSummaryDTO[]>([]);
  const [dashboardStats, setDashboardStats] = useState<StudentDashboardStatsDTO | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>('Just now');

  // Modals for "View Details" & "View All" actions
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showHomeworkModal, setShowHomeworkModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<AchievementItem | null>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(mapTab(initialTab));
    }
  }, [initialTab]);

  // Fetch all learning + profile data
  const loadAllData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setIsRefreshing(true);
      try {
        await Promise.allSettled([
          dispatch(fetchMyEnrollments()).unwrap(),
          getLearningPaths().then(setLearningPaths),
          getStudentDashboardStats().then(setDashboardStats),
          getMyProfile().then(setProfile),
        ]);
        const now = new Date();
        setLastUpdatedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (isManualRefresh && onShowToast) {
          onShowToast('Profile & learning dashboard refreshed!', 'success');
        }
      } catch (err) {
        console.error('Failed to load learning & profile data:', err);
      } finally {
        setIsRefreshing(false);
      }
    },
    [dispatch, onShowToast]
  );

  useEffect(() => {
    loadAllData();

    const handleSync = () => {
      loadAllData();
    };
    const handleUsageSync = () => {
      getStudentDashboardStats().then(setDashboardStats).catch(() => {});
    };
    window.addEventListener(LEARNING_UPDATED_EVENT, handleSync);
    window.addEventListener(USAGE_UPDATED_EVENT, handleUsageSync);
    return () => {
      window.removeEventListener(LEARNING_UPDATED_EVENT, handleSync);
      window.removeEventListener(USAGE_UPDATED_EVENT, handleUsageSync);
    };
  }, [loadAllData]);

  const handleRefresh = () => {
    loadAllData(true);
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutUserThunk()).unwrap();
      if (onShowToast) {
        onShowToast('Logged out successfully.', 'info');
      }
      onNavigate('/');
    } catch {
      onNavigate('/');
    }
  };

  // Continue Learning Click Handler
  const handleContinueLearning = () => {
    if (dashboardStats?.continueLearning?.courseSlug) {
      onNavigate(`/courses/${dashboardStats.continueLearning.courseSlug}/learn`);
      return;
    }
    if (enrollments.length > 0) {
      const active =
        enrollments.find((e) => e.status === 'ACTIVE' && (e.progressPercentage || 0) < 100) ||
        enrollments[0];
      const targetSlug = active.courseSlug || active.slug || active.course || active.courseId;
      if (targetSlug) {
        onNavigate(`/courses/${targetSlug}/learn`);
        return;
      }
    }
    if (learningPaths.length > 0) {
      onNavigate(`/paths/${learningPaths[0].slug}`);
      return;
    }
    onNavigate('/roles');
  };

  // Prepare carousel paths combining real DB paths and defaults
  const carouselPaths: LearningPathItem[] = useMemo(() => {
    if (learningPaths && learningPaths.length > 0) {
      return learningPaths.map((lp, idx) => {
        let iconType: 'cpp' | 'arvr' | '3d' | 'general' = 'general';
        const titleLower = lp.title.toLowerCase();
        if (titleLower.includes('c++') || titleLower.includes('cpp')) iconType = 'cpp';
        else if (titleLower.includes('ar') || titleLower.includes('vr') || titleLower.includes('xr')) iconType = 'arvr';
        else if (titleLower.includes('3d') || titleLower.includes('model') || titleLower.includes('unity')) iconType = '3d';
        else if (idx === 0) iconType = 'cpp';
        else if (idx === 1) iconType = 'arvr';
        else iconType = '3d';

        return {
          id: lp.id,
          title: lp.title,
          slug: lp.slug,
          progressPercentage: lp.overallProgressPercentage || 0,
          points: lp.totalPoints || 240 + idx * 150,
          iconType,
        };
      });
    }

    return [
      { id: 'lp-1', title: 'C++', slug: 'c-plus-plus', progressPercentage: 33, points: 240, iconType: 'cpp' },
      { id: 'lp-2', title: 'AR/VR', slug: 'ar-vr', progressPercentage: 18, points: 705, iconType: 'arvr' },
      { id: 'lp-3', title: '3D Modelling', slug: '3d-modelling', progressPercentage: 0, points: 185, iconType: '3d' },
    ];
  }, [learningPaths]);

  const validEnrollments = useMemo(
    () => enrollments.filter((e) => Boolean(e && e.courseId && e.courseTitle)),
    [enrollments]
  );

  // Dynamic filter counts for enrolled courses
  const counts = useMemo(() => {
    const all = validEnrollments.length;
    const inProgress = validEnrollments.filter(
      (e) => e.status === 'ACTIVE' && (e.progressPercentage || 0) < 100 && (e.progressPercentage || 0) > 0
    ).length;
    const completed = validEnrollments.filter(
      (e) => e.status === 'COMPLETED' || (e.progressPercentage !== undefined && e.progressPercentage >= 100)
    ).length;
    const notStarted = validEnrollments.filter(
      (e) => (e.progressPercentage || 0) === 0 && e.status !== 'COMPLETED'
    ).length;
    return { all, inProgress, completed, notStarted };
  }, [validEnrollments]);

  // Combined status filter & search query filtering
  const filteredCourses = useMemo(() => {
    return validEnrollments.filter((course) => {
      const rawProgress = typeof course.progressPercentage === 'number' ? course.progressPercentage : 0;
      const progress = Math.min(100, Math.max(0, Math.round(rawProgress)));
      const isCompleted = course.status === 'COMPLETED' || progress >= 100;
      const isNotStarted = !isCompleted && progress === 0;
      const isInProgress = !isCompleted && !isNotStarted;

      if (currentFilter === 'in-progress' && !isInProgress) return false;
      if (currentFilter === 'completed' && !isCompleted) return false;
      if (currentFilter === 'not-started' && !isNotStarted) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = (course.courseTitle || '').toLowerCase().includes(query);
        const categoryMatch = (course.category || '').toLowerCase().includes(query);
        const instructorMatch = (course.instructor || '').toLowerCase().includes(query);
        if (!titleMatch && !categoryMatch && !instructorMatch) {
          return false;
        }
      }

      return true;
    });
  }, [enrollments, currentFilter, searchQuery]);

  const handleResetFilters = () => {
    setCurrentFilter('all');
    setSearchQuery('');
  };

  const navTabs: Array<{ id: MyLearningTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'overview', label: 'My Learning Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile & Resume', icon: UserIcon },
    { id: 'compass', label: 'Career Compass', icon: Compass },
    { id: 'projects', label: 'Projects', icon: FolderGit2 },
    { id: 'credentials', label: 'Credentials', icon: Award },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const completionPct = profile?.profileCompletionPercentage ?? 0;
  const displayName = profile?.personalInfo?.fullName || activeUser?.name || dashboardStats?.user?.name || 'Learner';
  const enrollmentRecordsForProfile = useMemo(
    () =>
      enrollments.map((e: any) => ({
        ...e,
        courseId: e.courseId || e.course || e.id,
        courseTitle: e.courseTitle || e.title || 'Enrolled Course',
        progressPercentage: e.progressPercentage ?? e.progress ?? 0,
      })),
    [enrollments]
  );

  return (
    <div
      className={`w-full ${
        isAdminPortal
          ? 'bg-gradient-to-br from-[#F0F2FA] via-[#F5F7FF] to-[#EEF2FF] rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs'
          : 'min-h-screen bg-[#F5F7FA] text-[#172B4D] pb-20'
      } text-[#1E293B] font-sans selection:bg-purple-500 selection:text-white`}
    >
      {!isAdminPortal && (
        <>
          <div className="fixed top-0 left-0 w-96 h-96 bg-purple-200/40 rounded-full blur-3xl pointer-events-none -z-10" />
          <div className="fixed bottom-0 right-0 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl pointer-events-none -z-10" />
        </>
      )}

      <div className={`${isAdminPortal ? 'w-full' : 'max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6'} space-y-6`}>
        {/* ========================================================================= */}
        {/* TOP DASHBOARD HEADER                                                       */}
        {/* ========================================================================= */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-4 sm:gap-6">
            {!isAdminPortal && (
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('home')}
                className="flex items-center px-4 py-2 rounded-2xl bg-white/95 hover:bg-white backdrop-blur-md border border-white/80 shadow-2xs hover:shadow-xs transition-all cursor-pointer group focus:outline-none"
                title="InGage EduTech - Return to Home"
              >
                <img
                  src="/ingage-logo.png"
                  alt="InGage EduTech"
                  className="h-8 sm:h-9 w-auto max-w-[140px] object-contain transition-transform group-hover:scale-105"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.src.includes('ingage-logo-white-bg')) {
                      target.src = '/ingage-logo-white-bg.png';
                    }
                  }}
                />
              </button>
            )}

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight font-sans">
                  {isAdminPortal ? 'Admin Profile & My Learning' : 'My Learning & Profile'}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-lime-100 text-lime-800 border border-lime-200">
                  <Sparkles className="w-3 h-3 text-[#8DB600]" />
                  {completionPct}% Profile Complete
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#6B7280] font-medium mt-0.5">
                {isAdminPortal
                  ? 'Manage your administrator profile, career credentials, and active learning progress.'
                  : 'Track your learning journey, showcase your profile strength, and grow your career!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <span className="hidden sm:inline text-xs text-[#9CA3AF] font-medium">
              Updated: {lastUpdatedTime}
            </span>
            <button
              type="button"
              onClick={() => setIsEditMode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{isEditMode ? 'Back to Dashboard' : 'Edit Profile'}</span>
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/90 hover:bg-white text-[#1F2937] border border-white/80 shadow-xs hover:shadow-md text-xs font-bold transition-all cursor-pointer disabled:opacity-50 active:scale-95"
              title="Refresh learning and profile statistics"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#7C3AED] ${loading || isRefreshing ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Sub-view Navigation Pills */}
        {!isEditMode && (
          <div className="bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/80 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#7C3AED] to-indigo-600 text-white font-bold shadow-sm'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-purple-50/70'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Error Alert Banner */}
        {error && !loading && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="font-bold">Unable to synchronize some learning data.</p>
                <p className="text-xs text-rose-700 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              onClick={() => loadAllData(true)}
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {isEditMode ? (
          <FullEditProfileForm
            user={activeUser || null}
            profile={profile}
            onSaveSuccess={(updated) => {
              setProfile(updated);
              setIsEditMode(false);
            }}
            onCancel={() => setIsEditMode(false)}
            onShowToast={onShowToast}
            onChangePhoto={() => setIsPhotoModalOpen(true)}
          />
        ) : loading && !dashboardStats && !profile ? (
          <LearningSkeleton />
        ) : (
          /* ========================================================================= */
          /* MAIN 2-COLUMN LAYOUT: Left Profile Sidebar + Right Content Area           */
          /* ========================================================================= */
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* 1. Left Enriched Profile Sidebar */}
            <StudentProfileSidebar
              user={{
                name: displayName,
                role: activeUser?.role,
                email: activeUser?.email,
                phone: activeUser?.phone,
                avatar: activeUser?.avatar || activeUser?.profileImage || dashboardStats?.user?.avatar,
                education:
                  activeUser?.education ||
                  activeUser?.department ||
                  dashboardStats?.user?.education,
                department: activeUser?.department || dashboardStats?.user?.department,
                xp: dashboardStats?.user?.xp ?? profile?.xp ?? activeUser?.xp ?? 0,
                level: dashboardStats?.user?.level ?? activeUser?.level ?? 1,
                learningHours:
                  dashboardStats?.user?.learningHours ?? profile?.learningHours ?? activeUser?.learningHours ?? 0,
                currentStreak:
                  dashboardStats?.user?.currentStreak ?? profile?.currentStreak ?? activeUser?.currentStreak ?? 0,
                achievementsCount: dashboardStats?.user?.achievementsCount ?? 0,
                enrolledCoursesCount: enrollments.length,
              }}
              profile={profile}
              onNavigate={onNavigate}
              onChangePhoto={() => setIsPhotoModalOpen(true)}
              onEditProfile={() => setIsEditMode(true)}
              onViewPublicProfile={() => setIsPublicModalOpen(true)}
              onOpenProfileTab={() => setActiveTab('profile')}
            />

            {/* 2. Right Main Content Area */}
            <main className="flex-1 w-full space-y-6 min-w-0">
              {activeTab === 'overview' && (
                <>
                  {/* Main Welcome Banner */}
                  <WelcomeBanner
                    studentName={displayName}
                    onContinueLearning={handleContinueLearning}
                    continueText={
                      dashboardStats?.continueLearning?.courseTitle
                        ? `Continue: ${dashboardStats.continueLearning.courseTitle}`
                        : 'Continue Learning'
                    }
                  />

                  {/* Profile Snapshot & Strength Section inside My Learning */}
                  <section className="bg-white/95 backdrop-blur-xl rounded-[28px] p-6 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                      <div>
                        <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                          <UserIcon className="w-5 h-5 text-[#7C3AED]" />
                          Profile & Career Summary
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Update your profile fields below or switch to Profile & Resume to boost your completion score.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs self-start sm:self-auto"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Manage Profile Sections</span>
                      </button>
                    </div>

                    {/* Profile Strength Progress Bar */}
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50/80 via-indigo-50/70 to-lime-50/80 border border-purple-100 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
                          Profile Strength & Completeness
                        </span>
                        <span className="text-base font-black text-purple-700">
                          {completionPct}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white border border-purple-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-500 to-[#8DB600] transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(0, completionPct))}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {profile?.completedSections?.map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setActiveTab('profile')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100/80 text-emerald-800 border border-emerald-200 cursor-pointer hover:bg-emerald-100"
                          >
                            <Check className="w-3 h-3" />
                            <span>{sec}</span>
                          </button>
                        ))}
                        {profile?.missingSections?.map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() =>
                              sec.toLowerCase().includes('project')
                                ? setActiveTab('projects')
                                : setActiveTab('profile')
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white text-gray-600 border border-gray-200 cursor-pointer hover:border-purple-300 hover:text-purple-700"
                          >
                            + Add {sec}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Profile Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-bold uppercase text-gray-400">About / Bio</span>
                        <p className="text-gray-800 font-medium mt-1 line-clamp-3">
                          {profile?.personalInfo?.bio || 'Add a short professional bio in Profile & Resume.'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-bold uppercase text-gray-400 flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5 text-purple-600" />
                          Career Goal
                        </span>
                        <p className="text-gray-900 font-bold mt-1">
                          {profile?.careerGoal?.targetJobRole || 'Target role not set'}
                        </p>
                        <p className="text-gray-500 mt-0.5">
                          {[profile?.careerGoal?.preferredIndustry, profile?.careerGoal?.experienceLevel]
                            .filter(Boolean)
                            .join(' • ') || 'Set preferred industry & level'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <span className="text-[11px] font-bold uppercase text-gray-400">
                          Top Skills ({profile?.skills?.length ?? 0})
                        </span>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {profile?.skills && profile.skills.length > 0 ? (
                            profile.skills.slice(0, 5).map((skill) => (
                              <span
                                key={skill.id || skill.name}
                                className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-semibold text-[11px]"
                              >
                                {skill.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-500">No skills added yet</span>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                        <span className="text-[11px] font-bold uppercase text-gray-400 block">
                          Resume & Links
                        </span>
                        <div className="flex items-center gap-2 text-gray-800 font-semibold">
                          <FileText className="w-4 h-4 text-[#8DB600] shrink-0" />
                          <span className="truncate">
                            {profile?.resume?.filename || 'No resume uploaded'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-0.5">
                          {profile?.links?.linkedinUrl && (
                            <a
                              href={profile.links.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                              title="LinkedIn"
                            >
                              <Linkedin className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {profile?.links?.githubUrl && (
                            <a
                              href={profile.links.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-slate-200 text-slate-800 hover:bg-slate-300"
                              title="GitHub"
                            >
                              <Github className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {profile?.links?.portfolioUrl && (
                            <a
                              href={profile.links.portfolioUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="Portfolio"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Upper 3-Card Grid: Level Progress | Homework | Learning Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    <LevelProgressCard
                      percentage={dashboardStats?.levelProgress?.overallProgressPercentage ?? 0}
                      completedLessons={dashboardStats?.levelProgress?.completedLessons ?? 0}
                      remainingLessons={dashboardStats?.levelProgress?.remainingLessons ?? 0}
                      onViewDetails={() => setShowProgressModal(true)}
                    />

                    <HomeworkCard
                      items={dashboardStats?.homework || []}
                      onViewAll={() => setShowHomeworkModal(true)}
                      onItemClick={(item) => {
                        if (onShowToast) {
                          onShowToast(`Assignment "${item.title}" — Status: ${item.status}`, 'info');
                        }
                      }}
                    />

                    <WeeklyLearningStats
                      stats={dashboardStats?.weeklyStats}
                      statsByRange={dashboardStats?.weeklyStatsByRange}
                    />
                  </div>

                  {/* Lower 3-Card Grid: Your Learning Paths | Recent Activity | Achievements */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    <LearningPathsCarousel
                      paths={carouselPaths}
                      onViewAll={() => onNavigate('/roles')}
                      onOpenPath={(slug) => onNavigate(`/paths/${slug}`)}
                    />

                    <RecentActivity
                      activities={dashboardStats?.recentActivities}
                      onViewAll={() => setShowActivityModal(true)}
                    />

                    <AchievementsCard
                      achievements={dashboardStats?.achievements}
                      onViewAll={() => setShowAchievementsModal(true)}
                      onViewBadge={(ach) => setSelectedBadge(ach)}
                    />
                  </div>

                  {/* Enrolled Courses Explorer */}
                  <section className="bg-white/90 backdrop-blur-xl rounded-[28px] p-6 sm:p-7 border border-white/80 shadow-[0_10px_30px_rgba(80,70,180,0.06)] space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-[#111827] tracking-tight">
                          All Enrolled Courses
                        </h2>
                        <p className="text-xs text-[#6B7280] font-medium mt-0.5">
                          Filter and search through all your registered courses and interactive modules.
                        </p>
                      </div>

                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-100 text-purple-700 w-fit">
                        {enrollments.length} Total Registered
                      </span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
                      <CourseFilterTabs
                        currentFilter={currentFilter}
                        onFilterChange={setCurrentFilter}
                        counts={counts}
                      />

                      <CourseSearchBar
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                      />
                    </div>

                    {(searchQuery.trim() || currentFilter !== 'all') && (
                      <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                        <span>
                          Showing <strong className="text-gray-900">{filteredCourses.length}</strong> of{' '}
                          <strong className="text-gray-900">{enrollments.length}</strong> courses
                        </span>
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="text-purple-700 hover:text-purple-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset Filters</span>
                        </button>
                      </div>
                    )}

                    {enrollments.length === 0 ? (
                      <LearningEmptyState onNavigate={onNavigate} />
                    ) : filteredCourses.length === 0 ? (
                      <NoSearchResults
                        onReset={handleResetFilters}
                        searchQuery={searchQuery}
                        hasFilter={currentFilter !== 'all'}
                      />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                        {filteredCourses.map((course) => (
                          <EnrolledCourseCard
                            key={course.id}
                            course={course}
                            onNavigate={onNavigate}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === 'profile' && (
                <div className="space-y-6">
                  <ProfileCompletionCard
                    profile={profile}
                    onNavigateTab={(tab) => {
                      if (tab === 'projects') setActiveTab('projects');
                      else setIsEditMode(true);
                    }}
                  />

                  <PersonalInformation
                    user={activeUser || null}
                    profile={profile}
                    onRefresh={loadAllData}
                    onShowToast={onShowToast}
                  />

                  <EducationSection
                    educationList={profile?.education || []}
                    onRefresh={loadAllData}
                    onShowToast={onShowToast}
                  />

                  <CareerGoalSection
                    careerGoal={profile?.careerGoal || null}
                    onRefresh={loadAllData}
                    onNavigateToCompass={() => setActiveTab('compass')}
                    onShowToast={onShowToast}
                  />

                  <SkillsSection
                    skillsList={profile?.skills || []}
                    onRefresh={loadAllData}
                    onShowToast={onShowToast}
                  />

                  <ResumeSection
                    resume={profile?.resume || null}
                    onRefresh={loadAllData}
                    onShowToast={onShowToast}
                  />
                </div>
              )}

              {activeTab === 'compass' && (
                <div className="space-y-6">
                  <CareerCompassProfileSection
                    compass={profile?.careerCompass || null}
                    onNavigate={onNavigate}
                    onNavigateTab={() => setActiveTab('profile')}
                  />
                  <EnrolledCourses
                    enrollments={enrollmentRecordsForProfile}
                    onNavigate={onNavigate}
                    loading={loading}
                  />
                </div>
              )}

              {activeTab === 'projects' && (
                <StudentProjectsSection
                  projectsList={profile?.projects || []}
                  onRefresh={loadAllData}
                  onShowToast={onShowToast}
                />
              )}

              {activeTab === 'credentials' && (
                <div className="space-y-6">
                  <CredentialEdgeProfileSection onNavigate={onNavigate} />
                  <StudentCertificatesSection onNavigate={onNavigate} onShowToast={onShowToast} />
                </div>
              )}

              {activeTab === 'settings' && (
                <AccountSettings
                  user={activeUser || null}
                  onLogout={handleLogout}
                  onNavigate={onNavigate}
                  onShowToast={onShowToast}
                />
              )}
            </main>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* INTERACTIVE MODALS                                                        */}
      {/* ========================================================================= */}
      <ProfileImageModal
        isOpen={isPhotoModalOpen}
        onClose={() => setIsPhotoModalOpen(false)}
        currentUser={activeUser || null}
        onSuccessToast={onShowToast}
        onProfileUpdated={loadAllData}
      />

      <PublicProfileModal
        isOpen={isPublicModalOpen}
        onClose={() => setIsPublicModalOpen(false)}
        profile={profile}
      />

      {showProgressModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] max-w-md w-full p-6 shadow-2xl border border-white space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">Level Progress Details</h3>
              <button
                type="button"
                onClick={() => setShowProgressModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Overall Progress</span>
                <span className="font-extrabold text-purple-700">
                  {dashboardStats?.levelProgress?.overallProgressPercentage ?? 0}%
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Completed Lessons</span>
                <span className="font-bold text-gray-900">
                  {dashboardStats?.levelProgress?.completedLessons ?? 0}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Remaining Lessons</span>
                <span className="font-bold text-gray-900">
                  {dashboardStats?.levelProgress?.remainingLessons ?? 0}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Total Program Curriculum</span>
                <span className="font-bold text-gray-900">
                  {dashboardStats?.levelProgress?.totalLessons ?? 0}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProgressModal(false)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showHomeworkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] max-w-lg w-full p-6 shadow-2xl border border-white space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">All Student Homework</h3>
              <button
                type="button"
                onClick={() => setShowHomeworkModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(dashboardStats?.homework || []).map((hw) => (
                <div
                  key={hw.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 border border-gray-100"
                >
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">{hw.title}</h4>
                    <span className="text-xs text-gray-400">Assignment submission</span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                    {hw.status}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowHomeworkModal(false)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showActivityModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] max-w-lg w-full p-6 shadow-2xl border border-white space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">Recent Activity Log</h3>
              <button
                type="button"
                onClick={() => setShowActivityModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(dashboardStats?.recentActivities || []).map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 border border-gray-100 text-xs"
                >
                  <div className="flex items-center gap-2.5 font-bold text-gray-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{act.text}</span>
                  </div>
                  <span className="text-gray-400 font-medium">{act.timestamp}</span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowActivityModal(false)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {selectedBadge && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] max-w-sm w-full p-6 shadow-2xl border border-white text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-24 h-24 mx-auto flex items-center justify-center">
              <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-xl" fill="none">
                <path d="M28 50L18 76L32 68L40 76L36 50H28Z" fill="#DC2626" />
                <path d="M52 50L62 76L48 68L40 76L44 50H52Z" fill="#B91C1C" />
                <circle cx="40" cy="36" r="26" fill="#F59E0B" />
                <circle cx="40" cy="36" r="21" fill="#FBBF24" stroke="#D97706" strokeWidth="1.5" />
                <path
                  d="M40 20L44.5 30L55 31.5L47.5 39L49.5 49.5L40 44L30.5 49.5L32.5 39L25 31.5L35.5 30L40 20Z"
                  fill="#FFFFFF"
                />
              </svg>
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-purple-600">
                {selectedBadge.category || 'Official Badge'}
              </span>
              <h3 className="text-xl font-extrabold text-gray-900 mt-1">{selectedBadge.title}</h3>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">{selectedBadge.description}</p>
            </div>
            <div className="py-2 px-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              Verified & Earned by Student ✓
            </div>
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showAchievementsModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] max-w-lg w-full p-6 shadow-2xl border border-white space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h3 className="text-lg font-extrabold text-gray-900">All Achievements</h3>
              <button
                type="button"
                onClick={() => setShowAchievementsModal(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(dashboardStats?.achievements || []).map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 border border-gray-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                      🏆
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900">{ach.title}</h4>
                      <p className="text-xs text-gray-500">{ach.description}</p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      ach.unlocked ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    {ach.unlocked ? 'Unlocked ✓' : 'In Progress'}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAchievementsModal(false)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
