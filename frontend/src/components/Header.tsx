import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Building2,
  ChevronDown,
  Briefcase,
  Rocket,
  ArrowRight,
  Command,
  User,
  LogOut,
  BookOpen,
  Award,
  Settings,
  Bell,
  Home,
  ArrowLeft,
  ChevronRight,
  Download,
  MessageSquare,
  HelpCircle,
  Lock,
  LogIn,
  UserPlus,
  CreditCard,
  Menu,
  X,
  ShieldCheck,
  Layers,
  Check,
  Compass
} from 'lucide-react';
import { getExploreData, CareerExploreItem, ProjectExploreItem } from '../api/exploreApi';
import { getCredentialCourses, CredentialCourseDto } from '../api/credentialApi';
import { getAccessibleImageUrl } from '../api/authApi';
import { UserAvatar } from './UserAvatar';
import { UserProfile } from '../types';
import { useAppSelector } from '../store/hooks';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, param?: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: (mode: 'signup' | 'login') => void;
  onLogout?: () => void;
}

export function Header({ currentPath, onNavigate, currentUser: propUser, onOpenAuth, onLogout }: HeaderProps) {
  const { user: authUser } = useAppSelector((state) => state.auth);
  const currentUser = propUser || authUser;

  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [coursesMenuOpen, setCoursesMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [isSticky, setIsSticky] = useState(false);

  // 1. Sticky Header Detection: Adds .sticky class when user scrolls > 100px from top
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      setIsSticky(scrollY > 100);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check on mount

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 2. Prevent background page scrolling while mobile navigation menu is open
  useEffect(() => {
    if (mobileNavOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileNavOpen]);

  /**
   * 3. Smooth Scroll Navigation:
   * - Uses 70px offset so section headings are not hidden behind sticky navbar
   * - Sets scrolling duration to ~500ms using quadratic easing
   * - Safely handles missing section IDs
   */
  const smoothScrollToSection = (targetId: string, offset = 70, duration = 500): boolean => {
    const cleanId = targetId.replace(/^#/, '').trim();
    if (!cleanId) return false;

    const element = document.getElementById(cleanId);
    if (!element) {
      console.warn(`Target section #${cleanId} not found on this page.`);
      return false;
    }

    const startPos = window.pageYOffset || document.documentElement.scrollTop;
    const targetPos = Math.max(0, element.getBoundingClientRect().top + startPos - offset);
    const distance = targetPos - startPos;

    if (Math.abs(distance) < 2) return true;

    let startTime: number | null = null;

    // Quadratic easing for 500ms smooth animation
    const easeInOutQuad = (t: number, b: number, c: number, d: number) => {
      t /= d / 2;
      if (t < 1) return (c / 2) * t * t + b;
      t--;
      return (-c / 2) * (t * (t - 2) - 1) + b;
    };

    const animateScroll = (currentTime: number) => {
      if (startTime === null) startTime = currentTime;
      const elapsed = currentTime - startTime;
      const nextPos = easeInOutQuad(
        Math.min(elapsed, duration),
        startPos,
        distance,
        duration
      );
      window.scrollTo(0, nextPos);

      if (elapsed < duration) {
        requestAnimationFrame(animateScroll);
      } else {
        window.scrollTo(0, targetPos);
      }
    };

    requestAnimationFrame(animateScroll);
    return true;
  };

  /**
   * Helper to handle navbar anchor clicks (desktop & mobile)
   * Closes mobile navigation, prevents default anchor jump, and triggers smooth scroll
   */
  const handleNavAnchorClick = (
    e: React.MouseEvent,
    targetSectionId: string,
    fallbackRoute?: string
  ) => {
    e.preventDefault();
    setMobileNavOpen(false); // Automatically close mobile navigation

    if (currentPath === '/') {
      const scrolled = smoothScrollToSection(targetSectionId, 70, 500);
      if (!scrolled && fallbackRoute) {
        onNavigate(fallbackRoute);
      }
    } else {
      onNavigate('/');
      setTimeout(() => {
        smoothScrollToSection(targetSectionId, 70, 500);
      }, 150);
    }
  };

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const coursesMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const coursesCloseTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const userCloseTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [exploreCareers, setExploreCareers] = useState<CareerExploreItem[]>([]);
  const [exploreProjects, setExploreProjects] = useState<ProjectExploreItem[]>([]);
  const [exploreCredentialCourses, setExploreCredentialCourses] = useState<CredentialCourseDto[]>([]);
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreError, setExploreError] = useState<string | null>(null);

  const fetchExploreData = async () => {
    setExploreLoading(true);
    setExploreError(null);
    try {
      const [data, credCourses] = await Promise.all([
        getExploreData().catch(() => ({ careers: [], projects: [] })),
        getCredentialCourses().catch(() => [])
      ]);
      setExploreCareers(data.careers || []);
      setExploreProjects(data.projects || []);
      setExploreCredentialCourses(credCourses || []);
    } catch (err: any) {
      setExploreError(err?.message || 'Failed to load Explore data');
    } finally {
      setExploreLoading(false);
    }
  };

  useEffect(() => {
    fetchExploreData();
  }, []);

  const handleCoursesMouseEnter = () => {
    if (coursesCloseTimeoutRef.current) {
      clearTimeout(coursesCloseTimeoutRef.current);
      coursesCloseTimeoutRef.current = null;
    }
    setCoursesMenuOpen(true);
  };

  const handleCoursesMouseLeave = () => {
    coursesCloseTimeoutRef.current = setTimeout(() => {
      setCoursesMenuOpen(false);
    }, 200);
  };

  const handleUserMouseEnter = () => {
    if (userCloseTimeoutRef.current) {
      clearTimeout(userCloseTimeoutRef.current);
      userCloseTimeoutRef.current = null;
    }
    setUserMenuOpen(true);
  };

  const handleUserMouseLeave = () => {
    userCloseTimeoutRef.current = setTimeout(() => {
      setUserMenuOpen(false);
    }, 200);
  };

  useEffect(() => {
    setIsMac(typeof window !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform));
  }, []);

  // Keyboard shortcut listener (Cmd+K / Ctrl+K or '/')
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check Cmd+K or Ctrl+K
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      // Check '/' when not already in an input/textarea
      else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
      // Check Escape to dismiss
      else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        searchInputRef.current?.blur();
        setIsDropdownOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close courses menu, explore menu, user menu & search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (coursesMenuRef.current && !coursesMenuRef.current.contains(e.target as Node)) {
        setCoursesMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter Job Roles from dynamic backend data
  const matchingRoles = searchQuery.trim()
    ? exploreCareers
      .filter(
        (role) =>
          role.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          role.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .slice(0, 3)
    : [];

  // Filter Projects from dynamic backend data
  const matchingProjects = searchQuery.trim()
    ? exploreProjects
      .filter(
        (proj) =>
          proj.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (proj.industry && proj.industry.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (proj.category && proj.category.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      .slice(0, 3)
    : [];

  // Filter Credential Courses from dynamic backend data
  const matchingCredentialCourses = searchQuery.trim()
    ? exploreCredentialCourses
      .filter(
        (course) =>
          course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          course.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (course.credentialName && course.credentialName.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      .slice(0, 3)
    : [];

  const hasSuggestions = searchQuery.trim().length > 0 && (matchingRoles.length > 0 || matchingProjects.length > 0 || matchingCredentialCourses.length > 0);

  const handleSelectRole = (roleSlugOrId: string | number) => {
    setIsDropdownOpen(false);
    setSearchQuery('');
    onNavigate('/roles/' + roleSlugOrId, String(roleSlugOrId));
  };

  const handleSelectProject = (projSlugOrId: string | number) => {
    setIsDropdownOpen(false);
    setSearchQuery('');
    onNavigate('/projects', String(projSlugOrId));
  };

  const handleSelectCredentialCourse = (slug: string) => {
    setIsDropdownOpen(false);
    setSearchQuery('');
    onNavigate(`/credential-edge/${slug}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsDropdownOpen(false);
    // If top match is a role, navigate there, else project, else credential course, else careers
    if (matchingRoles.length > 0) {
      handleSelectRole(matchingRoles[0].slug || matchingRoles[0].id);
    } else if (matchingProjects.length > 0) {
      handleSelectProject(matchingProjects[0].slug || matchingProjects[0].id);
    } else if (matchingCredentialCourses.length > 0) {
      handleSelectCredentialCourse(matchingCredentialCourses[0].slug);
    } else {
      onNavigate('/careers');
    }
  };

  return (
    <header className={`main-header sticky top-0 z-40 w-full pt-2.5 sm:pt-3 pb-1 px-2.5 sm:px-6 pointer-events-none transition-all duration-300 ${isSticky ? 'sticky is-sticky' : ''} ${mobileNavOpen ? 'open-nav' : ''}`}>
      {/* Floating Pill Navbar Container (Soft Grey & Navy Corporate Theme) */}
      <div className={`nav-pill-container max-w-6xl xl:max-w-7xl mx-auto bg-white/95 hover:bg-white backdrop-blur-xl rounded-full border border-[#172B4D]/12 shadow-[0_6px_24px_rgba(23,43,77,0.06),0_2px_6px_rgba(23,43,77,0.03)] px-3 sm:px-5 lg:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 pointer-events-auto transition-all duration-300 ${isSticky ? 'shadow-[0_12px_32px_rgba(23,43,77,0.10)] bg-white border-[#172B4D]/16' : ''}`}>
        {/* Brand Logo & Divider (Left) */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <button
            id="nav-logo-btn"
            onClick={(e) => {
              e.preventDefault();
              setMobileNavOpen(false);
              if (currentPath === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                onNavigate('/');
              }
            }}
            className="flex items-center cursor-pointer group focus:outline-none"
            title="InGage EduTech"
          >
            <img
              src="/ingage-logo.png"
              alt="InGage EduTech"
              className="h-7 sm:h-9 lg:h-10 w-auto max-w-[110px] sm:max-w-none object-contain transition-transform group-hover:scale-105"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          </button>

          {/* Thin Vertical Separator Line */}
          <div className="hidden lg:block h-5 w-px bg-[#172B4D]/12" />
        </div>

        {/* Center: Navigation Links (Desktop >= 1024px so tablets 768-1023px never overflow) */}
        <div className="hidden lg:flex items-center gap-1.5 xl:gap-2">
          {/* Home Pill */}
          <button
            id="nav-home-pill-btn"
            onClick={(e) => {
              e.preventDefault();
              setMobileNavOpen(false);
              if (currentPath === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                onNavigate('/');
              }
            }}
            className={`px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${currentPath === '/'
              ? 'text-[#143B7D] font-bold'
              : 'text-[#172B4D]/80 hover:text-[#143B7D]'
              }`}
          >
            Home
          </button>

          {/* Courses Dropdown / Pill */}
          <div
            className="relative"
            ref={coursesMenuRef}
            onMouseEnter={handleCoursesMouseEnter}
            onMouseLeave={handleCoursesMouseLeave}
          >
            <button
              id="nav-courses-btn"
              onClick={(e) => handleNavAnchorClick(e, 'courses-section', '/courses')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${currentPath === '/courses' || currentPath.startsWith('/courses/') || coursesMenuOpen
                ? 'text-[#143B7D] font-bold'
                : 'text-[#172B4D]/80 hover:text-[#143B7D]'
                }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#8DB600]" />
              <span>Courses</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${coursesMenuOpen ? 'rotate-180 text-[#8DB600]' : 'text-slate-400'}`} />
            </button>

            {coursesMenuOpen && (
              <div
                id="courses-dropdown-menu"
                className="absolute left-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-3 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="p-2 border-b border-gray-100 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#143B7D]">Course Catalog</span>
                  <p className="text-[11px] text-gray-500 mt-0.5">Industry-verified learning tracks & certifications</p>
                </div>

                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setCoursesMenuOpen(false);
                      onNavigate('/courses');
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50/70 hover:text-[#143B7D] rounded-xl transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 group-hover:bg-blue-100/70 text-[#143B7D] flex items-center justify-center shrink-0">
                        <BookOpen className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 group-hover:text-[#143B7D]">All Courses Catalog</div>
                        <div className="text-[10px] text-gray-400 font-normal">Explore full courses & curriculum</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#143B7D] group-hover:translate-x-0.5 transition-all" />
                  </button>

                  <button
                    onClick={() => {
                      setCoursesMenuOpen(false);
                      onNavigate('/credential-edge');
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        <Award className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 group-hover:text-blue-700">Credential Certifications</div>
                        <div className="text-[10px] text-gray-400 font-normal">Industry certificates with digital badges</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* About Us */}
          <button
            id="nav-about-btn"
            onClick={() => onNavigate('/about')}
            className={`px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${currentPath === '/about'
              ? 'text-[#143B7D] font-bold'
              : 'text-[#172B4D]/80 hover:text-[#143B7D]'
              }`}
          >
            <span>About Us</span>
          </button>

          {/* Contact */}
          <button
            id="nav-contact-btn"
            onClick={() => onNavigate('/contact')}
            className={`px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${currentPath === '/contact'
              ? 'text-[#143B7D] font-bold'
              : 'text-[#172B4D]/80 hover:text-[#143B7D]'
              }`}
          >
            <span>Contact</span>
          </button>
        </div>

        {/* Minimal Corporate Capsule Search Bar */}
        <div ref={searchContainerRef} className="hidden md:block relative">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <div className="relative flex items-center bg-[#F5F7FA] hover:bg-[#EDF0F5] border border-[#172B4D]/14 rounded-full shadow-[inset_0_1.5px_3px_rgba(23,43,77,0.04)] pl-3.5 pr-1 py-1 transition-all focus-within:ring-2 focus-within:ring-[#172B4D]/15 focus-within:border-[#172B4D]/40 focus-within:bg-white">
              <input
                ref={searchInputRef}
                id="main-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => {
                  setIsFocused('search');
                  if (searchQuery.trim()) setIsDropdownOpen(true);
                }}
                onBlur={() => {
                  setTimeout(() => {
                    setIsFocused('');
                  }, 200);
                }}
                placeholder="Search..."
                className="w-24 md:w-32 lg:w-44 xl:w-56 bg-transparent text-xs sm:text-sm text-[#172B4D] placeholder:text-slate-400 focus:outline-none tracking-normal font-medium"
              />

              {/* Raised Pill Search Button */}
              <button
                type="submit"
                id="header-search-submit-btn"
                className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-[#F5F7FA] text-[#172B4D] rounded-full shadow-[0_1px_3px_rgba(23,43,77,0.08)] border border-[#172B4D]/12 text-xs sm:text-sm font-semibold transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-[#172B4D] stroke-[2.2]" />
                <span className="font-medium text-xs sm:text-sm text-[#172B4D] select-none">Search</span>
              </button>
            </div>
          </form>

          {/* Autocomplete Suggestions Dropdown */}
          {isDropdownOpen && hasSuggestions && (
            <div
              id="search-suggestions-dropdown"
              className="absolute left-0 right-0 sm:w-80 lg:w-96 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150"
            >
              {/* Job Roles Section */}
              {matchingRoles.length > 0 && (
                <div className="p-3 border-b border-gray-100">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-lime-700 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Job Roles</span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {matchingRoles.map((role) => (
                      <button
                        key={role.id}
                        onMouseDown={() => handleSelectRole(role.slug || role.id)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-lime-50/70 flex items-center justify-between group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-lime-100 text-lime-700 flex items-center justify-center text-xs">
                            <Briefcase className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 group-hover:text-lime-800">
                              {role.title}
                            </div>
                            <div className="text-xs text-gray-500">{role.category}</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-lime-600 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Projects Section */}
              {matchingProjects.length > 0 && (
                <div className="p-3 bg-gray-50/40 border-b border-gray-100">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#143B7D] flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5 text-[#8DB600]" />
                    <span>Hands-on Projects</span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {matchingProjects.map((proj) => (
                      <button
                        key={proj.id}
                        onMouseDown={() => handleSelectProject(proj.slug || proj.id)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50/70 flex items-center justify-between group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#143B7D] flex items-center justify-center text-xs">
                            <Rocket className="w-3.5 h-3.5 text-[#8DB600]" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 group-hover:text-[#143B7D]">
                              {proj.title}
                            </div>
                            <div className="text-xs text-[#8DB600] font-medium">Project Track</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#8DB600] group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Credential Courses Section */}
              {matchingCredentialCourses.length > 0 && (
                <div className="p-3 bg-blue-50/30">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Credential Courses</span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {matchingCredentialCourses.map((course) => (
                      <button
                        key={course.id}
                        onMouseDown={() => handleSelectCredentialCourse(course.slug)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50/70 flex items-center justify-between group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs">
                            <BookOpen className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-gray-900 group-hover:text-blue-800">
                              {course.title}
                            </div>
                            <div className="text-xs text-gray-500">{course.category}</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Nav Actions (From Screenshot: (?) Help icon, Log In pill, Sign Up pill) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile Search Toggle Button (< md) */}
          <button
            id="mobile-search-toggle-btn"
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-gray-700 hover:text-gray-950 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Toggle search"
          >
            <Search className="w-4 h-4" />
          </button>
          {/* Help (?) Icon Button */}
          <button
            id="nav-help-btn"
            onClick={() => {
              if (currentUser) {
                onNavigate('/profile/help');
              } else {
                const el = document.getElementById('why-choose-ingage-lms');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                else onNavigate('/careers');
              }
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#172B4D]/80 hover:text-[#172B4D] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
            title="Help Center"
            aria-label="Help Center"
          >
            <HelpCircle className="w-5 h-5 text-[#172B4D]" />
          </button>

          {/* Conditional Auth: Profile Avatar on Desktop & Mobile */}
          {currentUser ? (
            <div
              className="relative"
              ref={userMenuRef}
              onMouseEnter={handleUserMouseEnter}
              onMouseLeave={handleUserMouseLeave}
            >
              <div className="flex items-center gap-1 py-1">
                <button
                  id="nav-profile-btn"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onNavigate('/profile');
                  }}
                  className={`relative flex items-center justify-center rounded-full transition-all cursor-pointer focus:outline-none ${currentPath.startsWith('/profile') || currentPath === '/my-learning'
                    ? 'ring-2 ring-lime-500 ring-offset-2'
                    : 'hover:ring-2 hover:ring-lime-300'
                    }`}
                  title="Go to My Learning & Profile"
                  aria-label="Go to My Learning & Profile"
                >
                  <UserAvatar
                    name={currentUser?.name}
                    email={currentUser?.email}
                    avatarUrl={currentUser?.avatarUrl || currentUser?.avatar || currentUser?.profileImage}
                    size="sm"
                    alt={currentUser?.name || "Profile"}
                  />
                </button>

                <button
                  id="nav-profile-dropdown-arrow"
                  onClick={(e) => {
                    e.stopPropagation();
                    setUserMenuOpen(!userMenuOpen);
                  }}
                  className="hidden md:flex p-1 -ml-1 text-gray-400 hover:text-gray-700 cursor-pointer rounded transition-colors focus:outline-none items-center justify-center"
                  aria-label="Toggle profile menu"
                  aria-expanded={userMenuOpen}
                >
                  <svg
                    className={`w-2 h-2 fill-current text-gray-400 hover:text-gray-600 transition-transform duration-200 ${userMenuOpen ? 'rotate-180 text-[#8DB600]' : ''
                      }`}
                    viewBox="0 0 10 6"
                  >
                    <path d="M0 0l5 6 5-6z" />
                  </svg>
                </button>
              </div>

              {/* Profile Dropdown Menu Card (Desktop) */}
              {userMenuOpen && (
                <div
                  id="profile-dropdown-menu"
                  className="absolute right-0 mt-2 w-[min(14.5rem,calc(100vw-24px))] bg-white rounded-xl shadow-xl border border-gray-100 py-2.5 z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  {/* User Profile Header Card */}
                  <div className="px-3.5 py-2 mb-1.5 border-b border-gray-100 flex items-center gap-2.5">
                    <UserAvatar
                      name={currentUser?.name}
                      email={currentUser?.email}
                      avatarUrl={currentUser?.avatarUrl || currentUser?.avatar || currentUser?.profileImage}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs font-bold text-gray-900 truncate">{currentUser?.name || 'Learner'}</p>
                      <p className="text-[11px] text-gray-500 truncate">{currentUser?.email || ''}</p>
                    </div>
                  </div>

                  {/* Section 1: Profile, Certificates, Download Center */}
                  <div className="px-2">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-gray-50 flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <User className="w-4 h-4 text-gray-700" />
                      <span>My Learning & Profile</span>
                    </button>

                    <div className="pl-6 space-y-0.5 mt-0.5">
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/profile/edit');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-[#8DB600] hover:bg-lime-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Briefcase className="w-3.5 h-3.5 text-gray-500" />
                        <span>Profile & Resume</span>
                      </button>
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/profile/certificates');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-[#8DB600] hover:bg-lime-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5 text-gray-500" />
                        <span>Certificates</span>
                      </button>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/credential-edge/credentials');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-blue-600 hover:bg-blue-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                        <span>My Credentials</span>
                      </button>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/profile/downloads');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-[#8DB600] hover:bg-lime-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-gray-500" />
                        <span>Download Center</span>
                      </button>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/user/payments');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-[#8DB600] hover:bg-lime-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-gray-500" />
                        <span>Payment History</span>
                      </button>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="my-2 border-t border-gray-100" />

                  {/* Section 2: My Tickets, Help Center */}
                  <div className="px-2 space-y-0.5">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile/tickets');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-gray-50 flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-gray-700" />
                      <span>My Tickets</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile/help');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-gray-50 flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 text-gray-700" />
                      <span>Help Center</span>
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="my-2 border-t border-gray-100" />

                  {/* Section 3: Account Settings, Password Reset */}
                  <div className="px-2">
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile/settings');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-sm font-medium text-gray-800 hover:bg-gray-50 flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-gray-700" />
                      <span>Account Settings</span>
                    </button>

                    <div className="pl-6 space-y-0.5 mt-0.5">
                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('/profile/reset-password');
                        }}
                        className="w-full text-left px-3 py-1 rounded-md text-xs text-gray-600 hover:text-[#8DB600] hover:bg-lime-50/50 flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5 text-gray-500" />
                        <span>Password Reset</span>
                      </button>
                    </div>
                  </div>

                  {/* Instructor Studio Quick Link */}
                  {(currentUser.role?.toLowerCase() === 'instructor' ||
                    currentUser.role?.toLowerCase() === 'admin' ||
                    currentUser.role === 'ROLE_INSTRUCTOR' ||
                    currentUser.role === 'ROLE_ADMIN') && (
                      <>
                        <div className="my-2 border-t border-gray-100" />
                        <div className="px-2">
                          <button
                            id="nav-profile-instructor-btn"
                            onClick={() => {
                              setUserMenuOpen(false);
                              onNavigate('/instructor/dashboard');
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100/80 flex items-center gap-2.5 transition-colors cursor-pointer border border-blue-200/60"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                            <span>Instructor Studio</span>
                          </button>
                        </div>
                      </>
                    )}

                  {/* Admin Console Quick Link if role is Admin */}
                  {(currentUser.role?.toUpperCase() === 'ADMIN' ||
                    currentUser.role === 'ROLE_ADMIN' ||
                    currentUser.role === 'SUPER_ADMIN') && (
                      <>
                        <div className="my-2 border-t border-gray-100" />
                        <div className="px-2">
                          <button
                            id="nav-profile-admin-btn"
                            onClick={() => {
                              setUserMenuOpen(false);
                              onNavigate('/admin');
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold text-lime-700 bg-lime-50 hover:bg-lime-100/80 flex items-center gap-2.5 transition-colors cursor-pointer border border-lime-200/60"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-lime-600" />
                            <span>Admin Control Center</span>
                          </button>
                        </div>
                      </>
                    )}

                  {/* Sign out */}
                  <div className="my-2 border-t border-gray-100" />
                  <div className="px-2">
                    <button
                      id="nav-profile-signout-btn"
                      onClick={() => {
                        setUserMenuOpen(false);
                        if (onLogout) onLogout();
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-md text-xs text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-500" />
                      <span>Sign Out ({currentUser.name})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Log In and Sign Up buttons (Responsive across 320px phones, tablets, and desktops) */
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                id="nav-login-btn"
                onClick={() => {
                  if (onOpenAuth) {
                    onOpenAuth('login');
                  } else {
                    onNavigate('/login');
                  }
                }}
                className="hidden min-[375px]:inline-flex px-3.5 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold text-[#172B4D] bg-white hover:bg-[#F5F7FA] border border-[#172B4D]/20 rounded-full transition-all cursor-pointer shadow-2xs hover:border-[#172B4D]/40 whitespace-nowrap"
              >
                Log In
              </button>

              <button
                id="nav-signup-btn"
                onClick={() => {
                  if (onOpenAuth) {
                    onOpenAuth('signup');
                  } else {
                    onNavigate('/signup');
                  }
                }}
                className="hidden sm:inline-flex px-4 lg:px-6 py-1.5 text-xs sm:text-sm font-bold text-white bg-[#172B4D] hover:bg-[#0F1E38] rounded-full transition-all cursor-pointer shadow-sm shadow-[#172B4D]/20 whitespace-nowrap"
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile & Tablet Menu Hamburger Toggle (< 1024px) */}
          <button
            id="nav-mobile-menu-btn"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="lg:hidden p-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors focus:outline-none cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar (Only visible when mobileSearchOpen is true on < md) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 py-3 bg-white/95 backdrop-blur-md border-b border-gray-200/80 animate-in slide-in-from-top-2 duration-150">
          <form onSubmit={(e) => { handleSearchSubmit(e); setMobileSearchOpen(false); }} className="relative flex items-center">
            <div className="relative w-full flex items-center bg-[#E6E9EE] border border-gray-300/80 rounded-full shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.07)] pl-3.5 pr-1 py-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-b from-white via-[#FAFAFA] to-[#ECEEF2] text-gray-700 rounded-full shadow-[0_2px_4px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,1)] border border-gray-200/90 text-xs font-medium cursor-pointer shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-gray-600 stroke-[2.2]" />
                <span className="font-medium text-xs">Search</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile & Tablet Slide-out Navigation Drawer */}
      {mobileNavOpen && (
        <div className="nav-container mobile-nav-drawer lg:hidden fixed inset-x-0 top-[68px] h-[calc(100dvh-68px)] bg-white/98 backdrop-blur-md z-50 overflow-y-auto px-4 sm:px-6 py-5 sm:py-6 flex flex-col justify-between border-t border-gray-100 animate-in fade-in slide-in-from-top-2 duration-200 open-nav pointer-events-auto">
          <div className="space-y-4">
            {/* Quick Links */}
            <div className="space-y-1">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setMobileNavOpen(false);
                  if (currentPath === '/') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else {
                    onNavigate('/');
                  }
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${currentPath === '/' ? 'bg-blue-50 text-[#143B7D]' : 'text-gray-800 hover:bg-gray-50'
                  }`}
              >
                <Home className="w-4 h-4 text-[#143B7D]" />
                <span>Home</span>
              </button>

              <button
                onClick={(e) => handleNavAnchorClick(e, 'courses-section', '/courses')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${currentPath === '/courses' || currentPath.startsWith('/courses/') ? 'bg-blue-50 text-[#143B7D] font-bold' : 'text-gray-800 hover:bg-gray-50'
                  }`}
              >
                <BookOpen className="w-4 h-4 text-[#143B7D]" />
                <span>Courses</span>
              </button>

              <button
                onClick={() => { setMobileNavOpen(false); onNavigate('/careers'); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${currentPath === '/careers' || currentPath.startsWith('/roles/') ? 'bg-lime-50 text-lime-700' : 'text-gray-800 hover:bg-gray-50'
                  }`}
              >
                <Briefcase className="w-4 h-4 text-lime-600" />
                <span>Career Compass Roles</span>
              </button>

              <button
                onClick={() => { setMobileNavOpen(false); onNavigate('/employers'); }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${currentPath === '/employers' ? 'bg-lime-50 text-lime-700' : 'text-gray-800 hover:bg-gray-50'
                  }`}
              >
                <Building2 className="w-4 h-4 text-gray-500" />
                <span>For Employers</span>
              </button>

              <button
                onClick={() => {
                  onNavigate('/about');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <span>About Us</span>
              </button>

              <button
                onClick={() => {
                  onNavigate('/contact');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gray-800 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <span>Contact</span>
              </button>
            </div>

            {/* Authenticated Links in Mobile Drawer */}
            {currentUser && (
              <div className="pt-3 border-t border-gray-100 space-y-1">
                {/* Mobile User Header */}
                <div className="px-3.5 py-2.5 mb-2 flex items-center gap-3 bg-gradient-to-r from-lime-50/80 to-emerald-50/50 border border-lime-200/60 rounded-xl">
                  <UserAvatar
                    name={currentUser?.name}
                    email={currentUser?.email}
                    avatarUrl={currentUser?.avatarUrl || currentUser?.avatar || currentUser?.profileImage}
                    size="md"
                  />
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-bold text-gray-900 truncate">{currentUser?.name || 'Learner'}</p>
                    <p className="text-xs text-gray-500 truncate">{currentUser?.email || ''}</p>
                  </div>
                </div>

                <div className="px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gray-400">
                  My Account
                </div>
                <button
                  onClick={() => { setMobileNavOpen(false); onNavigate('/my-learning'); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-3">
                    <BookOpen className="w-4 h-4 text-lime-600" />
                    My Learning
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
                <button
                  onClick={() => { setMobileNavOpen(false); onNavigate('/credential-edge/credentials'); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    My Credentials
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
                <button
                  onClick={() => { setMobileNavOpen(false); onNavigate('/opportunities'); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-3">
                    <Briefcase className="w-4 h-4 text-lime-600" />
                    Opportunities
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
                <button
                  onClick={() => { setMobileNavOpen(false); onNavigate('/profile'); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-3">
                    <User className="w-4 h-4 text-gray-600" />
                    View Profile
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
                <button
                  onClick={() => { setMobileNavOpen(false); onNavigate('/user/payments'); }}
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-3">
                    <CreditCard className="w-4 h-4 text-gray-600" />
                    Payment History
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Actions: Sign Out or Log In / Sign Up */}
          <div className="pt-6 border-t border-gray-100">
            {currentUser ? (
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  if (onLogout) onLogout();
                }}
                className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Sign Out ({currentUser.name})</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setMobileNavOpen(false);
                    if (onOpenAuth) onOpenAuth('login');
                    else onNavigate('/login');
                  }}
                  className="w-full py-2.5 px-4 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl text-center transition-colors"
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    setMobileNavOpen(false);
                    if (onOpenAuth) onOpenAuth('signup');
                    else onNavigate('/signup');
                  }}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#143B7D] hover:bg-[#0D2854] rounded-xl text-center shadow-xs transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
