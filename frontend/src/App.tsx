/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { AiAssistantProvider, useAiAssistant } from './context/AiAssistantContext';
import { AuthModal } from './components/AuthModal';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UserProfile, AuthMode } from './types';
import { getCurrentUser, logoutUser, getAccessibleImageUrl } from './api/authApi';
import { AuthProvider, useAuth } from './context/AuthContext';
import { resolveUserDisplayName } from './utils/notifications';

// Helper to verify if user has Administrator authority
export const isAdminUser = (user?: UserProfile | null): boolean => {
  if (!user || !user.role) return false;
  const role = user.role.toUpperCase();
  return role === 'ADMIN' || role === 'ROLE_ADMIN' || role === 'SUPER_ADMIN';
};

// Helper to verify if user has Quality Inspector authority
export const isInspectorUser = (user?: UserProfile | null): boolean => {
  if (!user || !user.role) return false;
  const role = user.role.toUpperCase();
  return role === 'INSPECTOR' || role === 'ROLE_INSPECTOR' || role === 'ADMIN';
};

// Helper to verify if user has Instructor authority
export const isInstructorUser = (user?: UserProfile | null): boolean => {
  if (!user || !user.role) return false;
  const role = user.role.toUpperCase();
  return role === 'INSTRUCTOR' || role === 'ROLE_INSTRUCTOR' || role === 'FACULTY' || role === 'ADMIN';
};

// Protected Route Checker
export const isProtectedRoute = (path: string): boolean => {
  if (path === '/admin-login' || path === '/inspector-login') return false;
  if (path.startsWith('/admin')) return true;
  if (path.startsWith('/inspector')) return true;
  if (path.startsWith('/instructor')) return true;
  if (path.startsWith('/profile')) return true;
  if (path === '/my-learning') return true;
  if (path.includes('/activities/')) return false;
  if (path === '/my-projects' || path === '/projects-dashboard') return true;
  if (path.startsWith('/internship')) return true;
  if (path === '/jobs' || path === '/opportunities') return true;
  if (path.startsWith('/checkout') || path.startsWith('/buy')) return true;
  if (path === '/user/payments' || path === '/my-payments') return true;
  return false;
};

// Route Human-friendly Titles
export const getRouteTitle = (path: string): string => {
  if (path === '/admin/social-proof') return 'Hero Social Proof & Hiring Partners';
  if (path.startsWith('/admin/profile') || path === '/admin/my-learning') return 'Admin Profile & My Learning';
  if (path.startsWith('/admin')) return 'Ingage Admin Control Center';
  if (path.startsWith('/inspector')) return 'Ingage Quality & Audit Studio';
  if (path.startsWith('/instructor')) return 'Ingage Instructor Studio';
  if (path === '/programs') return 'Flagship Career Programs';
  if (path.startsWith('/profile/certificates')) return 'Certificates & Credentials';
  if (path.startsWith('/profile/downloads')) return 'Download Center';
  if (path.startsWith('/profile/tickets')) return 'My Support Tickets';
  if (path.startsWith('/profile/help')) return 'Help Center';
  if (path.startsWith('/profile/settings')) return 'Account Settings';
  if (path.startsWith('/profile/reset-password')) return 'Password Reset';
  if (path.startsWith('/profile')) return 'My Learning & Profile';
  if (path === '/my-learning') return 'My Learning & Profile';
  if (path.startsWith('/paths/') || path.startsWith('/learning-paths/')) return 'Learning Path';
  if (path.includes('/activities/')) return 'Activity Workspace';
  if (path.includes('/learn')) return 'Course Overview';
  if (path === '/my-projects' || path === '/projects-dashboard') return 'My Active Projects';
  if (path.startsWith('/internship')) return 'Internship Program';
  if (path === '/jobs' || path === '/opportunities') return 'Opportunities & Job Board';
  if (path.startsWith('/checkout') || path.startsWith('/buy')) return 'Course Enrollment & Checkout';
  if (path === '/user/payments' || path === '/my-payments') return 'My Payment History';
  if (path === '/payment/success') return 'Payment Confirmation';
  if (path === '/payment/failed') return 'Payment Status';
  return 'Protected Workspace';
};

// Core Public & LMS Pages
import { LandingPage } from './pages/LandingPage';
import { CareersPage } from './pages/CareersPage';
import { CareerDetailPage } from './pages/CareerDetailPage';
import { LearningPathPage } from './pages/LearningPathPage';
import { CourseOverviewPage } from './pages/CourseOverviewPage';
import { ActivityPlayerPage } from './pages/ActivityPlayerPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { JobsPage } from './pages/JobsPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { EmployersPage } from './pages/EmployersPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { InternshipPage } from './pages/InternshipPage';
import { InternshipProgramPage } from './pages/InternshipProgramPage';
import { MyProjectsPage } from './pages/MyProjectsPage';
import { VerifyOtpPage } from './pages/VerifyOtpPage';
import { CoursesPage } from './pages/CoursesPage';
import { DomainCourseFlowPage } from './pages/DomainCourseFlowPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { PaymentSuccessPage } from './pages/PaymentSuccessPage';
import { PaymentFailedPage } from './pages/PaymentFailedPage';
import { UserPaymentsPage } from './pages/UserPaymentsPage';
import { CertificateVerificationPage } from './pages/CertificateVerificationPage';
import { CertificateDetailPage } from './pages/CertificateDetailPage';
import { OAuthCallbackPage } from './pages/OAuthCallbackPage';
import { NotFound } from './pages/NotFound';

// Admin Pages & Layout
import { AdminLayout } from './admin/AdminLayout';
import { AdminDashboardPage } from './admin/pages/AdminDashboardPage';
import { AdminUsersPage } from './admin/pages/AdminUsersPage';
import { AdminUserDetailsPage } from './admin/pages/AdminUserDetailsPage';
import { AdminCoursesPage } from './admin/pages/AdminCoursesPage';
import { AdminCourseJobsPage } from './admin/pages/AdminCourseJobsPage';
import { AdminCategoriesPage } from './admin/pages/AdminCategoriesPage';
import { AdminAddCoursePage } from './admin/pages/AdminAddCoursePage';
import { AdminCourseAnalyticsPage } from './admin/pages/AdminCourseAnalyticsPage';
import { AdminPaymentsPage } from './admin/pages/AdminPaymentsPage';
import { AdminOrdersPage } from './admin/pages/AdminOrdersPage';
import { AdminDiscountsPage } from './admin/pages/AdminDiscountsPage';
import { AdminCourseProgressPage } from './admin/pages/AdminCourseProgressPage';
import { AdminCertificatesPage } from './admin/pages/AdminCertificatesPage';
import { AdminCareersPage } from './admin/pages/AdminCareersPage';
import { AdminOpportunitiesPage } from './admin/pages/AdminOpportunitiesPage';
import { AdminProjectsPage } from './admin/pages/AdminProjectsPage';
import { AdminActivityLogsPage } from './admin/pages/AdminActivityLogsPage';
import { AdminSettingsPage } from './admin/pages/AdminSettingsPage';
import { AdminSocialProofPage } from './admin/pages/AdminSocialProofPage';
import { AdminUnauthorizedPage } from './admin/pages/AdminUnauthorizedPage';
import { AdminCredentialEdgePage } from './admin/pages/AdminCredentialEdgePage';
import { AdminInspectionsPage } from './admin/pages/AdminInspectionsPage';
import { LearningPathStudioPage } from './admin/pages/LearningPathStudioPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { InspectorLoginPage } from './pages/InspectorLoginPage';
import { CredentialEdgePage } from './pages/CredentialEdgePage';
import { CredentialCourseDetailPage } from './pages/CredentialCourseDetailPage';
import { MyCredentialsPage } from './pages/MyCredentialsPage';

// Inspector Quality Studio Pages & Layout
import { InspectorLayout } from './inspector/InspectorLayout';
import { InspectorDashboardPage } from './inspector/pages/InspectorDashboardPage';
import { InspectorTasksPage } from './inspector/pages/InspectorTasksPage';
import { InspectorCoursesPage } from './inspector/pages/InspectorCoursesPage';
import { InspectorStudentsPage } from './inspector/pages/InspectorStudentsPage';
import { InspectorInstructorsPage } from './inspector/pages/InspectorInstructorsPage';
import { InspectorAssignmentsPage } from './inspector/pages/InspectorAssignmentsPage';
import { InspectorReportsPage } from './inspector/pages/InspectorReportsPage';
import { ShieldAlert } from 'lucide-react';

// Programs Page
import { ProgramsPage } from './pages/ProgramsPage';

// Instructor Studio Pages & Layout
import { InstructorLayout } from './instructor/InstructorLayout';
import { InstructorDashboardPage } from './instructor/pages/InstructorDashboardPage';
import { InstructorCoursesPage } from './instructor/pages/InstructorCoursesPage';
import { InstructorAssignmentsPage } from './instructor/pages/InstructorAssignmentsPage';
import { InstructorStudentsPage } from './instructor/pages/InstructorStudentsPage';
import { InstructorEarningsPage } from './instructor/pages/InstructorEarningsPage';
import { recordUsageHeartbeat } from './api/learningWorkflowApi';
import { LessonCompletionToastHost } from './components/learning/SlimLessonCompletionToast';
import { useToast } from './components/toast/useToast.js';

function AppContent() {
  const {
    currentUser,
    isAuthenticated,
    isAuthLoading,
    login,
    logout,
  } = useAuth();

  const [currentPath, setCurrentPath] = useState<string>(() => {
    const rawPath = typeof window !== 'undefined' ? (window.location.pathname || '/') : '/';
    const token = typeof window !== 'undefined' ? localStorage.getItem('ingage_token') : null;

    // Dedicated portal logins for Admin and Inspector
    if (rawPath.startsWith('/admin') && !token) {
      try {
        window.history.replaceState({}, '', '/admin-login');
      } catch {}
      return '/admin-login';
    }
    if (rawPath.startsWith('/inspector') && !token) {
      try {
        window.history.replaceState({}, '', '/inspector-login');
      } catch {}
      return '/inspector-login';
    }

    // If an unauthenticated user with NO token directly visits a protected route, redirect to '/login'
    if (isProtectedRoute(rawPath) && !token) {
      try {
        sessionStorage.setItem('ingage_redirect_after_auth', rawPath);
        window.history.replaceState({}, '', '/login');
      } catch {
        // noop
      }
      return '/login';
    }
    return rawPath;
  });

  const [roleParam, setRoleParam] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname || '';
      if (p.startsWith('/roles/')) return p.slice(7).split('?')[0].split('#')[0] || 'data-analyst';
      if (p.startsWith('/paths/')) return p.slice(7).split('?')[0].split('#')[0] || 'data-analyst';
      if (p.startsWith('/courses/')) return p.slice(9).split('?')[0].split('#')[0] || '';
    }
    return 'data-analyst';
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(() => {
    const p = typeof window !== 'undefined' ? (window.location.pathname || '/') : '/';
    const token = typeof window !== 'undefined' ? localStorage.getItem('ingage_token') : null;

    if (isProtectedRoute(p) && !token) {
      if (p.startsWith('/admin') || p.startsWith('/inspector')) return false;
      return true;
    }
    return p === '/signup' || p === '/login' || p === '/forgot-password';
  });

  const [authModalMode, setAuthModalMode] = useState<AuthMode>(() => {
    const p = typeof window !== 'undefined' ? (window.location.pathname || '/') : '/';
    const token = typeof window !== 'undefined' ? localStorage.getItem('ingage_token') : null;

    if (isProtectedRoute(p) && !token) {
      return 'login';
    }
    if (p === '/forgot-password') return 'forgot-password';
    return p === '/login' ? 'login' : 'signup';
  });

  const { showToast, notify } = useToast();
  const { setContext: setAiContext } = useAiAssistant();
  const activePathRef = React.useRef<string>(currentPath);
  useEffect(() => {
    activePathRef.current = currentPath;
  }, [currentPath]);

  // Automatic active time tracking for both User & Admin portals
  useEffect(() => {
    if (!isAuthenticated || !currentUser) return;

    let accumulatedSec = 0;
    let lastTick = Date.now();
    let hasSentInitial = false;
    let flushing = false;

    const flushHeartbeat = async (minThresholdSec: number) => {
      if (flushing || accumulatedSec < minThresholdSec) return;
      const toSend = Math.min(300, Math.round(accumulatedSec));
      accumulatedSec = 0;
      flushing = true;
      hasSentInitial = true;
      try {
        await recordUsageHeartbeat({
          seconds: toSend,
          path: activePathRef.current,
        });
      } finally {
        flushing = false;
      }
    };

    const tick = () => {
      const now = Date.now();
      if (!document.hidden) {
        const delta = Math.max(0, Math.min(30, (now - lastTick) / 1000));
        accumulatedSec += delta;
        if (!hasSentInitial && accumulatedSec >= 10) {
          void flushHeartbeat(10);
        } else if (accumulatedSec >= 30) {
          void flushHeartbeat(30);
        }
      }
      lastTick = now;
    };

    const intervalId = window.setInterval(tick, 5000);
    const handleVisibility = () => {
      if (document.hidden) {
        tick();
        void flushHeartbeat(10);
      } else {
        lastTick = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAuthenticated, currentUser?.id, currentUser?.userId]);

  // Keep Global AI Assistant (openai/gpt-oss-120b) context synced with active page/route
  const aiStudentName = currentUser?.fullName || currentUser?.name || 'Learner';
  useEffect(() => {
    const nextCourse = currentPath === '/' ? 'InGage LMS Platform' : getRouteTitle(currentPath);
    const nextModule = currentPath === '/' ? 'Landing Page & Explore' : getRouteTitle(currentPath);
    const nextDesc = `User is viewing: ${getRouteTitle(currentPath)} (${currentPath})`;
    setAiContext((prev) => {
      if (
        prev.courseTitle === nextCourse &&
        prev.moduleTitle === nextModule &&
        prev.studentName === aiStudentName &&
        prev.lessonDescription === nextDesc
      ) {
        return prev;
      }
      return {
        courseTitle: nextCourse,
        moduleTitle: nextModule,
        studentName: aiStudentName,
        lessonDescription: nextDesc,
      };
    });
  }, [currentPath, aiStudentName, setAiContext]);

  // Check if initial direct access was intercepted for an unauthenticated visitor
  useEffect(() => {
    const token = localStorage.getItem('ingage_token');
    const savedRedirect = sessionStorage.getItem('ingage_redirect_after_auth');
    if (savedRedirect && (savedRedirect.startsWith('/admin') || savedRedirect.startsWith('/inspector'))) {
      try {
        sessionStorage.removeItem('ingage_redirect_after_auth');
      } catch {}
    } else if (!token && savedRedirect) {
      notify('AUTH_REQUIRED', { target: getRouteTitle(savedRedirect) });
    }
  }, []);

  // Keep state synchronized with browser URL
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname || '/';
      const token = localStorage.getItem('ingage_token');

      // If user navigates history to an admin or inspector route while unauthenticated
      if (path.startsWith('/admin') && !token && !isAuthenticated && !isAuthLoading) {
        setCurrentPath('/admin-login');
        return;
      }
      if (path.startsWith('/inspector') && !token && !isAuthenticated && !isAuthLoading) {
        setCurrentPath('/inspector-login');
        return;
      }

      // If user navigates history to a protected route while completely unauthenticated and not loading
      if (isProtectedRoute(path) && !token && !isAuthenticated && !isAuthLoading) {
        try {
          sessionStorage.setItem('ingage_redirect_after_auth', path);
          window.history.replaceState({}, '', '/login');
        } catch {}
        setCurrentPath('/login');
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
        showToast(`Please sign in to access ${getRouteTitle(path)}.`);
        return;
      }

      setCurrentPath(path);
      if (path.startsWith('/roles/')) {
        setRoleParam(path.replace('/roles/', ''));
      } else if (path.startsWith('/paths/')) {
        setRoleParam(path.replace('/paths/', ''));
      } else if (path === '/signup') {
        setAuthModalMode('signup');
        setIsAuthModalOpen(true);
      } else if (path === '/login') {
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
      } else if (path === '/forgot-password') {
        setAuthModalMode('forgot-password');
        setIsAuthModalOpen(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated, isAuthLoading]);

  // Sync auth modal if path changes
  useEffect(() => {
    if (currentPath === '/signup') {
      setAuthModalMode('signup');
      setIsAuthModalOpen(true);
    } else if (currentPath === '/login') {
      const urlParams = new URLSearchParams(window.location.search);
      const errorMsg = urlParams.get('error');
      if (errorMsg) {
        showToast(decodeURIComponent(errorMsg), 'error');
      }
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
    } else if (currentPath === '/forgot-password') {
      setAuthModalMode('forgot-password');
      setIsAuthModalOpen(true);
    }
  }, [currentPath]);

  // Remember intended destination for post-auth redirection
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('ingage_redirect_after_auth');
    } catch {
      return null;
    }
  });



  const handleOpenAuth = useCallback((mode: AuthMode = 'signup', redirectUrl?: string) => {
    if (redirectUrl) {
      setRedirectAfterAuth(redirectUrl);
      try {
        sessionStorage.setItem('ingage_redirect_after_auth', redirectUrl);
      } catch {
        // ignore
      }
    }
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const handleRequireAuth = useCallback(
    (intendedPath: string, pageTitle?: string) => {
      setRedirectAfterAuth(intendedPath);
      try {
        sessionStorage.setItem('ingage_redirect_after_auth', intendedPath);
      } catch {
        // ignore
      }
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
      if (pageTitle) {
        showToast(`Please sign in or create an account to access ${pageTitle}.`);
      }
    },
    [showToast]
  );

  const handleAuthSuccess = (user: UserProfile) => {
    const token = localStorage.getItem('ingage_token') || '';
    authStateRef.current.isAuthenticated = true;
    setIsAuthModalOpen(false);
    login(token, user);

    // Retrieve and clear any intended redirect path
    const targetRedirect = redirectAfterAuth || sessionStorage.getItem('ingage_redirect_after_auth');
    setRedirectAfterAuth(null);
    try {
      sessionStorage.removeItem('ingage_redirect_after_auth');
    } catch {
      // ignore
    }

    const displayName = resolveUserDisplayName(user);

    // Normal User / Student Login from website:
    // IMPORTANT: Normal website sign-in must NEVER automatically redirect to /admin or /inspector!
    // Admin access is strictly reserved for /admin-login with administrator credentials.
    if (
      targetRedirect &&
      targetRedirect !== '/login' &&
      targetRedirect !== '/signup' &&
      targetRedirect !== '/forgot-password' &&
      targetRedirect !== '/' &&
      !targetRedirect.startsWith('/admin') &&
      !targetRedirect.startsWith('/inspector')
    ) {
      notify('AUTH_LOGIN_SUCCESS', { userName: displayName });
      navigate(targetRedirect);
      return;
    }

    notify('AUTH_LOGIN_SUCCESS', { userName: displayName });

    const roleUpper = String(user.role || '').toUpperCase();
    if (roleUpper === 'INSTRUCTOR') {
      navigate('/instructor');
      return;
    }

    navigate('/my-learning');
  };

  const handleLogout = async () => {
    const wasAdmin = currentPath.startsWith('/admin');
    await logout();
    setRedirectAfterAuth(null);
    notify('AUTH_LOGOUT_SUCCESS');
    if (wasAdmin || isProtectedRoute(currentPath)) {
      navigate('/login');
    }
  };

  const authStateRef = useRef({ isAuthenticated, isAuthLoading, currentPath });
  authStateRef.current = { isAuthenticated, isAuthLoading, currentPath };

  const navigate = useCallback(
    (path: string, param?: string) => {
      let targetPath = path;
      if (param) {
        setRoleParam(param);
      }

      if (path === '/signup') {
        setAuthModalMode('signup');
        setIsAuthModalOpen(true);
        setCurrentPath(path);
        try {
          window.history.pushState({}, '', path);
        } catch {
          // noop
        }
        return;
      }

      if (path === '/login') {
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
        setCurrentPath(path);
        try {
          window.history.pushState({}, '', path);
        } catch {
          // noop
        }
        return;
      }

      if (path === '/forgot-password') {
        setAuthModalMode('forgot-password');
        setIsAuthModalOpen(true);
        setCurrentPath(path);
        try {
          window.history.pushState({}, '', path);
        } catch {
          // noop
        }
        return;
      }

      if (path.startsWith('/roles/')) {
        const p = path.split('/')[2] || param || 'data-analyst';
        setRoleParam(p);
        targetPath = `/roles/${p}`;
      } else if (path.startsWith('/paths/')) {
        const p = path.split('/')[2] || param || 'data-analyst';
        setRoleParam(p);
        targetPath = `/paths/${p}`;
      } else if (path.startsWith('/courses/')) {
        const p = path.split('/courses/')[1] || param || '';
        if (p) {
          setRoleParam(p);
        }
      } else if (path === '/payment/success' && param) {
        setRoleParam(param);
      }

      // Intercept protected routes if user has no token / not authenticated
      const token = localStorage.getItem('ingage_token');
      const { isAuthenticated: authed, isAuthLoading: loadingAuth } = authStateRef.current;
      if (isProtectedRoute(targetPath) && !token && !authed && !loadingAuth) {
        if (targetPath.startsWith('/admin')) {
          setCurrentPath('/admin-login');
          try {
            window.history.pushState({}, '', '/admin-login');
          } catch {}
          return;
        }
        if (targetPath.startsWith('/inspector')) {
          setCurrentPath('/inspector-login');
          try {
            window.history.pushState({}, '', '/inspector-login');
          } catch {}
          return;
        }

        setRedirectAfterAuth(targetPath);
        const fallbackUrl = '/';
        try {
          sessionStorage.setItem('ingage_redirect_after_auth', targetPath);
          window.history.replaceState({}, '', fallbackUrl);
        } catch {
          // ignore
        }
        setCurrentPath(fallbackUrl);
        showToast(`Please sign in to access ${getRouteTitle(targetPath)}.`);
        handleOpenAuth('login', targetPath);
        return;
      }

      authStateRef.current.currentPath = targetPath;
      setCurrentPath(targetPath);
      try {
        window.history.pushState({}, '', targetPath);
      } catch {
        // Graceful fallback if pushState is restricted in iframe
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleOpenAuth, showToast]
  );

  const handleCloseAuth = useCallback(() => {
    setIsAuthModalOpen(false);
    const activePath = authStateRef.current.currentPath;
    if (activePath === '/login' || activePath === '/signup' || activePath === '/forgot-password') {
      navigate('/');
    }
  }, [navigate]);

  // Render the matching view
  const renderCurrentPage = () => {
    const routePath = currentPath.split('?')[0].split('#')[0];

    // Admin Routes
    if (routePath === '/admin-login') {
      return <AdminLoginPage onNavigate={navigate} onShowToast={showToast} />;
    }

    if (currentPath === '/inspector-login') {
      return <InspectorLoginPage onNavigate={navigate} onShowToast={showToast} />;
    }

    if (currentPath.startsWith('/admin')) {
      if (isAuthLoading) {
        return (
          <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-8 space-y-4">
            <div className="w-8 h-8 border-2 border-lime-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-semibold text-slate-400">Verifying administrator credentials...</p>
          </div>
        );
      }
      if (!currentUser) {
        return <AdminLoginPage onNavigate={navigate} onShowToast={showToast} />;
      }
      if (!isAdminUser(currentUser)) {
        return <AdminUnauthorizedPage onNavigate={navigate} onOpenAuth={() => navigate('/admin-login')} />;
      }

      let adminContent: React.ReactNode = null;
      if (currentPath === '/admin' || currentPath === '/admin/dashboard') {
        adminContent = <AdminDashboardPage onNavigate={navigate} />;
      } else if (currentPath === '/admin/users') {
        adminContent = <AdminUsersPage onNavigate={navigate} currentUser={currentUser} />;
      } else if (currentPath === '/admin/instructors') {
        adminContent = <AdminUsersPage onNavigate={navigate} currentUser={currentUser} initialRoleFilter="INSTRUCTOR" />;
      } else if (currentPath.startsWith('/admin/users/')) {
        const userId = currentPath.replace('/admin/users/', '') || '1';
        adminContent = <AdminUserDetailsPage userId={userId} onNavigate={navigate} />;
      } else if (currentPath === '/admin/courses/new') {
        adminContent = <AdminAddCoursePage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath.startsWith('/admin/courses/') && currentPath.endsWith('/edit')) {
        const parts = currentPath.split('/');
        const rawId = parts[3];
        const courseId = isNaN(Number(rawId)) ? rawId : Number(rawId);
        adminContent = <AdminAddCoursePage courseId={courseId} onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath.startsWith('/admin/courses/') && currentPath.endsWith('/analytics')) {
        const parts = currentPath.split('/');
        const rawId = parts[3];
        const courseId = isNaN(Number(rawId)) ? rawId : Number(rawId);
        adminContent = <AdminCourseAnalyticsPage courseId={courseId} onNavigate={navigate} />;
      } else if (currentPath === '/admin/categories') {
        adminContent = <AdminCategoriesPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/courses') {
        adminContent = <AdminCoursesPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/course-jobs') {
        adminContent = <AdminCourseJobsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (
        routePath === '/admin/course-flow' ||
        routePath === '/admin/domain-flow'
      ) {
        adminContent = (
          <DomainCourseFlowPage
            isAdminMode={true}
            onNavigate={navigate}
            currentUser={currentUser}
            onShowToast={showToast}
          />
        );
      } else if (currentPath === '/admin/learning-paths') {
        adminContent = <LearningPathStudioPage mode="admin" onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/credential-edge') {
        adminContent = <AdminCredentialEdgePage />;
      } else if (currentPath === '/admin/payments') {
        adminContent = <AdminPaymentsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/orders') {
        adminContent = <AdminOrdersPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/discounts') {
        adminContent = <AdminDiscountsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/progress' || currentPath === '/admin/enrollments') {
        adminContent = <AdminCourseProgressPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/certificates') {
        adminContent = <AdminCertificatesPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/inspections') {
        adminContent = <AdminInspectionsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath.startsWith('/admin/paths/')) {
        const pathSlug = currentPath.replace('/admin/paths/', '').split('?')[0].split('#')[0] || 'data-analyst';
        adminContent = (
          <LearningPathPage
            slug={pathSlug}
            onNavigate={navigate}
          />
        );
      } else if (currentPath.startsWith('/admin/careers/')) {
        const careerSlug = currentPath.replace('/admin/careers/', '').split('?')[0].split('#')[0] || '3d-modelling';
        adminContent = (
          <LearningPathPage
            slug={careerSlug}
            onNavigate={navigate}
          />
        );
      } else if (currentPath === '/admin/careers') {
        adminContent = <AdminCareersPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/opportunities') {
        adminContent = <AdminOpportunitiesPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/projects') {
        adminContent = <AdminProjectsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/admin/activity' || currentPath === '/admin/notifications') {
        adminContent = <AdminActivityLogsPage />;
      } else if (currentPath === '/admin/my-learning' || currentPath.startsWith('/admin/profile')) {
        let adminTab = 'overview';
        if (currentPath === '/admin/profile/certificates' || currentPath === '/admin/profile/credentials') {
          adminTab = 'credentials';
        } else if (currentPath === '/admin/profile/compass') {
          adminTab = 'compass';
        } else if (currentPath === '/admin/profile/projects') {
          adminTab = 'projects';
        } else if (currentPath === '/admin/profile/settings') {
          adminTab = 'settings';
        } else if (currentPath === '/admin/profile/edit') {
          adminTab = 'profile';
        }
        adminContent = (
          <MyLearningPage
            isAdminPortal={true}
            initialTab={adminTab}
            currentUser={currentUser}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        );
      } else if (currentPath === '/admin/settings') {
        adminContent = <AdminSettingsPage onNavigate={navigate} currentUser={currentUser} onShowToast={showToast} />;
      } else if (
        currentPath === '/admin/social-proof' ||
        currentPath.startsWith('/admin/social-proof') ||
        currentPath === '/admin/mission' ||
        currentPath.startsWith('/admin/mission')
      ) {
        adminContent = <AdminSocialProofPage onNavigate={navigate} onShowToast={showToast} />;
      } else {
        adminContent = <AdminDashboardPage onNavigate={navigate} onShowToast={showToast} />;
      }

      return (
        <AdminLayout
          currentPath={currentPath}
          onNavigate={navigate}
          currentUser={currentUser}
          onLogout={handleLogout}
        >
          {adminContent}
        </AdminLayout>
      );
    }

    // Inspector Quality & Audit Studio Routes
    if (currentPath.startsWith('/inspector')) {
      if (isAuthLoading) {
        return (
          <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-8 space-y-4">
            <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-semibold text-slate-400">Verifying inspector credentials...</p>
          </div>
        );
      }
      if (!currentUser) {
        return <InspectorLoginPage onNavigate={navigate} onShowToast={showToast} />;
      }
      if (!isInspectorUser(currentUser)) {
        return (
          <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-white">Access Denied: Inspector Role Required</h2>
            <p className="text-sm text-slate-400 max-w-md">
              Your account ({currentUser.email}) does not have Quality Inspector permissions.
            </p>
            <button
              onClick={() => navigate(isAdminUser(currentUser) ? '/admin/dashboard' : '/')}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {isAdminUser(currentUser) ? 'Return to Admin Dashboard' : 'Return to Home'}
            </button>
          </div>
        );
      }

      let inspectorContent: React.ReactNode = null;
      if (currentPath === '/inspector' || currentPath === '/inspector/dashboard') {
        inspectorContent = <InspectorDashboardPage onNavigate={navigate} />;
      } else if (currentPath === '/inspector/tasks') {
        inspectorContent = <InspectorTasksPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/inspector/courses') {
        inspectorContent = <InspectorCoursesPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/inspector/students') {
        inspectorContent = <InspectorStudentsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/inspector/instructors') {
        inspectorContent = <InspectorInstructorsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/inspector/assignments') {
        inspectorContent = <InspectorAssignmentsPage onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/inspector/reports') {
        inspectorContent = <InspectorReportsPage onNavigate={navigate} onShowToast={showToast} />;
      } else {
        inspectorContent = <InspectorDashboardPage onNavigate={navigate} />;
      }

      return (
        <InspectorLayout
          currentPath={currentPath}
          onNavigate={navigate}
          currentUser={currentUser}
          onLogout={handleLogout}
        >
          {inspectorContent}
        </InspectorLayout>
      );
    }

    // Instructor Studio Routes
    if (currentPath.startsWith('/instructor')) {
      if (isAuthLoading) {
        return (
          <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-8 space-y-4">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-semibold text-slate-300">Verifying faculty credentials...</p>
          </div>
        );
      }
      if (!currentUser) {
        return (
          <ProtectedRoute
            isAuthenticated={false}
            isLoading={false}
            intendedPath={currentPath}
            pageTitle="Ingage Instructor Studio"
            onRequireAuth={handleRequireAuth}
            onNavigate={navigate}
          >
            <LandingPage onNavigate={navigate} />
          </ProtectedRoute>
        );
      }

      let instructorContent: React.ReactNode = null;
      if (currentPath === '/instructor' || currentPath === '/instructor/dashboard') {
        instructorContent = <InstructorDashboardPage onNavigate={navigate} />;
      } else if (currentPath === '/instructor/courses') {
        instructorContent = <InstructorCoursesPage onNavigate={navigate} />;
      } else if (currentPath === '/instructor/studio') {
        instructorContent = <LearningPathStudioPage mode="instructor" onNavigate={navigate} onShowToast={showToast} />;
      } else if (currentPath === '/instructor/assignments') {
        instructorContent = <InstructorAssignmentsPage />;
      } else if (currentPath === '/instructor/students') {
        instructorContent = <InstructorStudentsPage />;
      } else if (currentPath === '/instructor/earnings') {
        instructorContent = <InstructorEarningsPage />;
      } else {
        instructorContent = <InstructorDashboardPage onNavigate={navigate} />;
      }

      return (
        <InstructorLayout
          currentPath={currentPath}
          onNavigate={navigate}
          currentUser={currentUser}
        >
          {instructorContent}
        </InstructorLayout>
      );
    }

    // Public Certificate Verification Hub
    if (
      currentPath.startsWith('/certificate/verify') ||
      currentPath.startsWith('/certificates/verify') ||
      currentPath.startsWith('/verify/certificate')
    ) {
      const parts = currentPath.split('/verify/');
      const code = parts.length > 1 ? parts[1].split('?')[0].split('#')[0] : '';
      return <CertificateVerificationPage code={code} onNavigate={navigate} />;
    }

    // Individual Certificate View & Download
    if (currentPath.startsWith('/certificates/') && !currentPath.includes('/verify')) {
      const certId = currentPath.slice(14).split('?')[0].split('#')[0];
      return (
        <CertificateDetailPage
          certificateId={certId}
          onNavigate={navigate}
          onShowToast={showToast}
        />
      );
    }

    // Immediate fallback: Never render protected view if user is not authenticated and not loading
    if (isProtectedRoute(currentPath) && !currentUser && !isAuthLoading) {
      return <LandingPage onNavigate={navigate} />;
    }

    if (currentPath === '/oauth/callback') {
      return <OAuthCallbackPage onNavigate={navigate} onShowToast={showToast} />;
    }

    if (currentPath.startsWith('/verify-otp') || currentPath.startsWith('/login/verify-otp') || currentPath.startsWith('/verify-email')) {
      return <VerifyOtpPage onNavigate={navigate} onOpenAuth={handleOpenAuth} onShowToast={showToast} />;
    }
    if (routePath === '/' || routePath === '/signup' || routePath === '/login' || routePath.startsWith('/reset-password')) {
      return <LandingPage onNavigate={navigate} />;
    }
    if (routePath === '/careers') {
      return <CareersPage onNavigate={navigate} />;
    }
    if (routePath === '/domains') {
      return <DomainCourseFlowPage onNavigate={navigate} currentUser={currentUser} />;
    }
    if (routePath === '/programs') {
      return <ProgramsPage onNavigate={navigate} onShowToast={showToast} />;
    }
    if (routePath === '/credential-edge') {
      return (
        <CredentialEdgePage
          onNavigate={navigate}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
        />
      );
    }
    if (routePath === '/credential-edge/credentials') {
      return (
        <MyCredentialsPage
          onNavigate={navigate}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onShowToast={showToast}
        />
      );
    }
    if (routePath.startsWith('/credential-edge/')) {
      const credSlug = routePath.slice(17);
      return (
        <CredentialCourseDetailPage
          slug={credSlug}
          onNavigate={navigate}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onShowToast={showToast}
        />
      );
    }
    if (routePath === '/courses') {
      return <CoursesPage onNavigate={navigate} currentUser={currentUser} />;
    }
    if (currentPath.startsWith('/courses/') && currentPath.includes('/activities/')) {
      const cleanPath = currentPath.split('?')[0].split('#')[0];
      const parts = cleanPath.slice(9).split('/activities/');
      const cId = parts[0] || roleParam;
      const actId = parts[1] || '';
      return (
        <ActivityPlayerPage
          courseId={cId}
          activityId={actId}
          onNavigate={navigate}
          onAuthRequired={handleOpenAuth}
        />
      );
    }
    if (currentPath.startsWith('/courses/') && currentPath.includes('/learn')) {
      const cleanPath = currentPath.split('?')[0].split('#')[0];
      const cId = cleanPath.slice(9).split('/learn')[0] || roleParam;
      return (
        <CourseOverviewPage
          courseId={cId}
          onNavigate={navigate}
          onAuthRequired={handleOpenAuth}
        />
      );
    }
    if (currentPath.startsWith('/courses/')) {
      const courseId = currentPath.slice(9).split('?')[0].split('#')[0] || roleParam;
      return (
        <CourseDetailPage
          courseId={courseId}
          onNavigate={navigate}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onShowToast={showToast}
        />
      );
    }
    if (currentPath.startsWith('/paths/') || currentPath.startsWith('/learning-paths/')) {
      const prefixLen = currentPath.startsWith('/paths/') ? 7 : 16;
      const pathSlug = currentPath.slice(prefixLen).split('?')[0].split('#')[0] || roleParam;
      return <LearningPathPage slug={pathSlug} onNavigate={navigate} />;
    }
    if (routePath === '/payment/success') {
      return <PaymentSuccessPage dataJson={roleParam} onNavigate={navigate} />;
    }
    if (routePath === '/payment/failed') {
      return <PaymentFailedPage onNavigate={navigate} />;
    }
    if (currentPath === '/user/payments' || currentPath === '/my-payments') {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="My Payment History"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <UserPaymentsPage onNavigate={navigate} currentUser={currentUser} />
        </ProtectedRoute>
      );
    }
    const isCurrentUserAdmin = Boolean(
      currentUser &&
      ['admin', 'super_admin', 'role_admin'].includes(String(currentUser.role).toLowerCase()) &&
      String(currentUser.role).toLowerCase() !== 'student' &&
      String(currentUser.role).toLowerCase() !== 'learner'
    );

    if (currentPath.startsWith('/roles/')) {
      const roleSlug = currentPath.slice(7).split('?')[0].split('#')[0] || roleParam || 'data-analyst';
      return (
        <CareerDetailPage
          roleId={roleSlug}
          onNavigate={navigate}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onShowToast={showToast}
        />
      );
    }
    if (currentPath === '/projects') {
      return (
        <ProjectsPage
          onNavigate={navigate}
          onShowToast={showToast}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
        />
      );
    }
    if (currentPath === '/jobs' || currentPath === '/opportunities') {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="Opportunities"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <OpportunitiesPage
            onNavigate={navigate}
            onShowToast={showToast}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
          />
        </ProtectedRoute>
      );
    }
    if (currentPath === '/my-learning') {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="My Learning & Profile"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <MyLearningPage
            initialTab="overview"
            currentUser={currentUser}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        </ProtectedRoute>
      );
    }
    if (currentPath === '/internship-program' || currentPath === '/internship-overview' || currentPath === '/internship-intro') {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="Internship Program Overview"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <InternshipProgramPage onNavigate={navigate} onShowToast={showToast} />
        </ProtectedRoute>
      );
    }
    if (currentPath.startsWith('/internship')) {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="Active Internship Program"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <InternshipPage onNavigate={navigate} onShowToast={showToast} />
        </ProtectedRoute>
      );
    }
    if (currentPath === '/my-projects' || currentPath === '/projects-dashboard') {
      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle="My Projects"
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <MyProjectsPage onNavigate={navigate} onShowToast={showToast} currentUser={currentUser} />
        </ProtectedRoute>
      );
    }
    if (currentPath.startsWith('/profile')) {
      let initialTab: string = 'overview';
      if (currentPath === '/profile/certificates' || currentPath === '/profile/credentials') initialTab = 'credentials';
      else if (currentPath === '/profile/compass') initialTab = 'compass';
      else if (currentPath === '/profile/edit' || currentPath === '/profile/personal' || currentPath === '/profile/education' || currentPath === '/profile/career' || currentPath === '/profile/skills' || currentPath === '/profile/resume') initialTab = 'profile';
      else if (currentPath === '/profile/learning') initialTab = 'overview';
      else if (currentPath === '/profile/projects') initialTab = 'projects';
      else if (currentPath === '/profile/settings' || currentPath === '/profile/reset-password') initialTab = 'settings';
      else initialTab = 'overview';

      return (
        <ProtectedRoute
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          intendedPath={currentPath}
          pageTitle={getRouteTitle(currentPath)}
          onRequireAuth={handleRequireAuth}
          onNavigate={navigate}
        >
          <MyLearningPage
            initialTab={initialTab}
            currentUser={currentUser}
            onNavigate={navigate}
            onShowToast={showToast}
          />
        </ProtectedRoute>
      );
    }
    if (currentPath === '/employers') {
      return <EmployersPage onNavigate={navigate} />;
    }

    // Catch-all route: Unique Education-Themed 404 Error Page for unregistered frontend URLs
    return <NotFound onNavigate={navigate} />;
  };

  const isActivityWorkspace = currentPath.includes('/activities/');
  const isAdminRoute = currentPath.startsWith('/admin') && currentPath !== '/admin-login';
  const isInspectorRoute = currentPath.startsWith('/inspector') && currentPath !== '/inspector-login';

  return (
    <div
      className={`min-h-screen ${
        isAdminRoute ? 'bg-slate-950 text-slate-100' : isInspectorRoute ? 'bg-[#F4F6F9] text-slate-800' : 'bg-[#F5F7FA] text-[#172B4D]'
      } flex flex-col font-sans selection:bg-[#172B4D]/10 selection:text-[#172B4D] relative`}
    >
      {/* Global Header (Hidden on Admin, Inspector Studio & Fullscreen Activity Workspace) */}
      {!isAdminRoute && !isInspectorRoute && !isActivityWorkspace && (
        <ErrorBoundary fallbackTitle="Header navigation is temporarily unavailable">
          <Header
            currentPath={currentPath}
            onNavigate={navigate}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
            onLogout={handleLogout}
          />
        </ErrorBoundary>
      )}

      {/* Main Page Content */}
      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Failed to load page content">
          {renderCurrentPage()}
        </ErrorBoundary>
      </main>

      {/* Global Footer (Hidden on Admin, Inspector Studio & Fullscreen Activity Workspace) */}
      {!isAdminRoute && !isInspectorRoute && !isActivityWorkspace && <Footer onNavigate={navigate} />}

      {/* Global Floating AI Assistant (Powered by openai/gpt-oss-120b) - Replaces ScreenNavigator across all pages */}
      <AiAssistantWidget onShowToast={showToast} />

      {/* Global Slim Floating Lesson Completion Toast (Fixed bottom-center across all lesson types) */}
      <LessonCompletionToastHost />

      {/* Global Authentication Modal (Create Account / Log In / Forgot Password) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={handleCloseAuth}
        onSuccess={handleAuthSuccess}
        onNavigate={navigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AiAssistantProvider>
        <AppContent />
      </AiAssistantProvider>
    </AuthProvider>
  );
}

