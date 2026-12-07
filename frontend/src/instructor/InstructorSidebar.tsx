import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  FileText,
  Users,
  DollarSign,
  ArrowLeft,
  GraduationCap,
  X,
} from 'lucide-react';

interface InstructorSidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const InstructorSidebar: React.FC<InstructorSidebarProps> = ({
  currentPath,
  onNavigate,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const navItems = [
    { label: 'Overview', path: '/instructor/dashboard', icon: LayoutDashboard },
    { label: 'My Courses', path: '/instructor/courses', icon: BookOpen },
    { label: 'Course Studio', path: '/instructor/studio', icon: Layers },
    { label: 'Assignments', path: '/instructor/assignments', icon: FileText },
    { label: 'Students', path: '/instructor/students', icon: Users },
    { label: 'Earnings & Payouts', path: '/instructor/earnings', icon: DollarSign },
  ];

  const handleNav = (path: string) => {
    onNavigate(path);
    if (onCloseMobile) onCloseMobile();
  };

  const sidebarBody = (
    <div className="w-64 h-full bg-[#142B4A] text-white flex flex-col">
      {/* Brand Header */}
      <div className="p-5 sm:p-6 border-b border-slate-700/60 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base tracking-tight text-white font-['Plus_Jakarta_Sans'] truncate">
              INGAGE EDUTECH
            </h1>
            <span className="inline-block text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-cyan-300 border border-cyan-500/30">
              Instructor Studio
            </span>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentPath === item.path ||
            (item.path === '/instructor/dashboard' && currentPath === '/instructor');

          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Return to LMS Student View */}
      <div className="p-4 border-t border-slate-700/60 shrink-0">
        <button
          onClick={() => handleNav('/')}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs font-semibold transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Exit to Student View</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 sticky top-0 h-dvh">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 h-dvh transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarBody}
      </aside>
    </>
  );
};
