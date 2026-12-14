import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  GraduationCap,
  Users,
  BriefcaseBusiness,
  Briefcase,
  Sparkles,
  Layers,
  CreditCard,
  Tag,
  Award,
  Settings,
  ClipboardCheck,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Star,
} from 'lucide-react';

export interface AdminSidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: '',
    items: [
      {
        name: 'Dashboard',
        path: '/admin',
        icon: LayoutDashboard,
      },
    ],
  },

  {
    title: 'COURSE MANAGEMENT',
    items: [
      {
        name: 'Courses',
        path: '/admin/courses',
        icon: BookOpen,
      },
      {
        name: 'Course Jobs',
        path: '/admin/course-jobs',
        icon: Briefcase,
      },
      {
        name: 'Course Flow Editor',
        path: '/admin/course-flow',
        icon: Layers,
      },
      {
        name: 'Learning Path Studio',
        path: '/admin/learning-paths',
        icon: Layers,
      },
      {
        name: 'Categories',
        path: '/admin/categories',
        icon: FolderTree,
      },
      {
        name: 'Enrollments',
        path: '/admin/progress',
        icon: GraduationCap,
      },
    ],
  },

  {
    title: 'USER MANAGEMENT',
    items: [
      {
        name: 'Users',
        path: '/admin/users',
        icon: Users,
      },
    ],
  },

  {
    title: 'CAREER & OPPORTUNITY',
    items: [
      {
        name: 'Careers',
        path: '/admin/careers',
        icon: BriefcaseBusiness,
      },
      {
        name: 'Opportunities',
        path: '/admin/opportunities',
        icon: Sparkles,
      },
    ],
  },

  {
    title: 'PROJECT MANAGEMENT',
    items: [
      {
        name: 'Projects',
        path: '/admin/projects',
        icon: Layers,
      },
    ],
  },

  {
    title: 'PAYMENTS & DISCOUNTS',
    items: [
      {
        name: 'Payments',
        path: '/admin/payments',
        icon: CreditCard,
      },
      {
        name: 'Discounts',
        path: '/admin/discounts',
        icon: Tag,
      },
    ],
  },

  {
    title: 'CERTIFICATIONS',
    items: [
      {
        name: 'Certificates',
        path: '/admin/certificates',
        icon: Award,
      },
    ],
  },

  {
    title: 'QUALITY & AUDIT',
    items: [
      {
        name: 'Inspection Reports',
        path: '/admin/inspections',
        icon: ClipboardCheck,
      },
    ],
  },

  {
    title: 'LANDING PAGE CONTENT',
    items: [
      {
        name: 'Landing Page & Mission',
        path: '/admin/social-proof',
        icon: Star,
      },
    ],
  },

  {
    title: 'PROFILE',
    items: [
      {
        name: 'My Learning & Profile',
        path: '/admin/profile',
        icon: User,
      },
    ],
  },

  {
    title: 'SYSTEM',
    items: [
      {
        name: 'Settings',
        path: '/admin/settings',
        icon: Settings,
      },
    ],
  },
];

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentPath,
  onNavigate,
  onLogout,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const isItemActive = (path: string): boolean => {
    // Dashboard
    if (path === '/admin') {
      return (
        currentPath === '/admin' ||
        currentPath === '/admin/' ||
        currentPath === '/admin/dashboard'
      );
    }

    // Enrollments
    if (path === '/admin/progress') {
      return (
        currentPath === '/admin/progress' ||
        currentPath === '/admin/enrollments'
      );
    }

    // Profile & My Learning
    if (path === '/admin/profile') {
      return (
        currentPath === '/admin/profile' ||
        currentPath.startsWith('/admin/profile/') ||
        currentPath === '/admin/my-learning'
      );
    }

    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  const handleNavigation = (path: string) => {
    onNavigate(path);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-white/10 bg-[#0F2347] text-slate-200 select-none">

      {/* =========================================================
          BRAND HEADER
      ========================================================= */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">

        {/* Logo */}
        <div
          className="
            grid h-10 w-10 shrink-0 place-items-center
            rounded-xl
            bg-[#8DB600]
            text-white
            shadow-xs
          "
        >
          <GraduationCap className="h-5 w-5" />
        </div>

        {/* Brand */}
        {!collapsed && (
          <div className="min-w-0 flex-1">

            <div className="flex items-center gap-2">

              <span className="truncate text-xl font-bold tracking-tight text-white">
                in<span className="text-[#8DB600]">gage</span>
              </span>

              <span
                className="
                  shrink-0
                  rounded-md
                  border border-[#8DB600]/35
                  bg-[#8DB600]/15
                  px-1.5
                  py-0.5
                  text-[10px]
                  font-semibold
                  uppercase
                  tracking-wider
                  text-[#C5E86C]
                "
              >
                Admin
              </span>

            </div>

            <p className="mt-0.5 text-xs font-normal text-slate-300/80">
              LMS Admin Panel
            </p>

          </div>
        )}

        {/* Mobile Close */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="
            ml-auto
            rounded-lg
            p-1.5
            text-emerald-300/70
            transition-colors
            hover:bg-white/10
            hover:text-white
            md:hidden
          "
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* =========================================================
          NAVIGATION
      ========================================================= */}
      <nav
        className="
          flex-1
          overflow-y-auto
          px-2.5
          py-3
          scrollbar-thin
          scrollbar-track-transparent
          scrollbar-thumb-emerald-900
        "
      >
        <div className="space-y-4">

          {navGroups.map((group, groupIndex) => (
            <div key={`${group.title}-${groupIndex}`} className="space-y-1">

              {/* Group title */}
              {group.title && !collapsed && (
                <p
                  className="
                    px-3
                    pb-1
                    pt-2
                    text-xs
                    font-semibold
                    uppercase
                    tracking-wider
                    text-slate-400
                  "
                >
                  {group.title}
                </p>
              )}

              {/* Navigation items */}
              {group.items.map(({ name, path, icon: Icon }) => {
                const active = isItemActive(path);

                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => handleNavigation(path)}
                    title={collapsed ? name : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`
                      group
                      flex
                      w-full
                      items-center
                      gap-3
                      rounded-xl
                      px-3
                      py-2.5
                      text-sm
                      ${active ? 'font-semibold' : 'font-medium'}
                      transition-all
                      duration-200

                      ${active
                        ? `
                            bg-[#143B7D]
                            text-white
                            shadow-xs
                            border border-white/15
                          `
                        : `
                            text-slate-300
                            hover:bg-white/10
                            hover:text-white
                          `
                      }

                      ${collapsed ? 'justify-center px-2' : ''}
                    `}
                  >

                    {/* Icon */}
                    <Icon
                      className={`
                        h-[18px]
                        w-[18px]
                        shrink-0
                        transition-colors
                        duration-200

                        ${active
                          ? 'text-[#C5E86C]'
                          : 'text-slate-400 group-hover:text-white'
                        }
                      `}
                    />

                    {/* Label */}
                    {!collapsed && (
                      <span className="truncate">
                        {name}
                      </span>
                    )}

                  </button>
                );
              })}

            </div>
          ))}

        </div>

        {/* Quick Course Shortcuts */}
        {!collapsed && (
          <div className="mx-3 my-3 p-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-white">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#8DB600]" />
                <span>Course Studio</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug mb-3">
              Manage domains, learning paths, and course transcripts.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/admin/courses')}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#8DB600] hover:bg-[#7CA800] text-white font-semibold text-xs transition cursor-pointer"
            >
              Open Courses
            </button>
          </div>
        )}
      </nav>

      {/* =========================================================
          FOOTER
      ========================================================= */}
      <div
        className="
          shrink-0
          space-y-1
          border-t
          border-white/10
          bg-[#0B1A36]
          p-2.5
        "
      >

        {/* Logout */}
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`
            flex
            w-full
            items-center
            gap-3
            rounded-xl
            px-3
            py-2.5
            text-sm
            font-medium
            text-slate-300
            transition-colors

            hover:bg-rose-500/15
            hover:text-rose-200

            ${collapsed ? 'justify-center px-2' : ''}
          `}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />

          {!collapsed && (
            <span>
              Logout
            </span>
          )}
        </button>

        {/* Collapse / Expand */}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          className="
            hidden
            w-full
            items-center
            justify-center
            rounded-xl
            p-2
            text-emerald-300/60
            transition-colors
            hover:bg-white/[0.07]
            hover:text-white
            md:flex
          "
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

      </div>
    </div>
  );

  return (
    <>
      {/* =========================================================
          DESKTOP SIDEBAR
      ========================================================= */}
      <aside
        className={`
          fixed
          inset-y-0
          left-0
          z-30
          hidden
          transition-all
          duration-300
          ease-in-out
          md:block

          ${collapsed ? 'w-20' : 'w-64'}
        `}
      >
        {sidebarContent}
      </aside>

      {/* =========================================================
          MOBILE BACKDROP
      ========================================================= */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="
            fixed
            inset-0
            z-40
            bg-slate-950/60
            backdrop-blur-sm
            transition-opacity
            md:hidden
          "
          aria-hidden="true"
        />
      )}

      {/* =========================================================
          MOBILE DRAWER
      ========================================================= */}
      <aside
        className={`
          fixed
          inset-y-0
          left-0
          z-50
          w-72
          max-w-[85vw]
          h-dvh
          transform
          shadow-2xl
          transition-transform
          duration-300
          ease-in-out
          md:hidden

          ${mobileOpen
            ? 'translate-x-0'
            : '-translate-x-full'
          }
        `}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default AdminSidebar;