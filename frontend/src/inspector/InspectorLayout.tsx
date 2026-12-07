import React, { useState } from 'react';
import {
  ClipboardCheck,
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  Users,
  GraduationCap,
  FileText,
  AlertTriangle,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { UserProfile } from '../types';
import { UserAvatar } from '../components/UserAvatar';

interface InspectorLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export function InspectorLayout({
  currentPath,
  onNavigate,
  currentUser,
  onLogout,
  children,
}: InspectorLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Dashboard', path: '/inspector/dashboard', icon: LayoutDashboard },
    { label: 'Latest Updates', path: '/inspector/tasks', icon: CheckSquare },
    { label: 'Ofsted Inspections', path: '/inspector/courses', icon: BookOpen },
    { label: 'Student Monitoring', path: '/inspector/students', icon: GraduationCap },
    { label: 'Instructor Monitoring', path: '/inspector/instructors', icon: Users },
    { label: 'Assignment Monitoring', path: '/inspector/assignments', icon: FileText },
    { label: 'Inspection Reports', path: '/inspector/reports', icon: AlertTriangle },
  ];

  const handleNav = (path: string) => {
    onNavigate(path);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-dvh bg-[#F4F6F9] text-slate-800 flex flex-col md:flex-row font-sans">
      {/* Mobile Header Bar */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[#167C40] shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 tracking-tight truncate">Ofsted Insights</div>
            <div className="text-[10px] font-mono text-emerald-600 uppercase tracking-widest font-semibold truncate">
              Renewed EIF 2026
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-slate-600 hover:text-slate-900 rounded-lg focus:outline-none cursor-pointer shrink-0"
          aria-label="Toggle inspector navigation"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-dvh overflow-y-auto w-64 bg-white border-r border-slate-200 p-4 flex flex-col justify-between z-40 transition-transform duration-200 shadow-xs shrink-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
      >
        <div className="space-y-6">
          {/* Logo Brand matching Image 3 */}
          <div className="hidden md:flex items-center gap-3 px-2 pt-2 pb-1">
            <div className="w-9 h-9 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-700 shadow-xs">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-black text-slate-900 tracking-tight leading-tight">
                Ofsted Insights
              </div>
              <div className="text-[10px] font-sans font-medium text-slate-500">
                Renewed EIF 2026
              </div>
            </div>
          </div>

          {/* Inspector Badge Card */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex items-center gap-3">
            <UserAvatar
              name={currentUser?.name || 'Inspector'}
              email={currentUser?.email}
              avatarUrl={currentUser?.avatar}
              size="sm"
              alt="Inspector"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-800 truncate">
                {currentUser?.name || 'Authorized Inspector'}
              </div>
              <div className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active Auditor
              </div>
            </div>
          </div>

          {/* Navigation Links matching Image 3 */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentPath === item.path ||
                (item.path !== '/inspector/dashboard' && currentPath.startsWith(item.path));
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${isActive
                    ? 'bg-blue-50 text-[#1E70EB] font-bold border border-blue-100 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#1E70EB]' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <button
            onClick={() => handleNav('/inspector/reports?action=new')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#167C40] hover:bg-[#126433] text-white shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ New Report</span>
          </button>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main View Area */}
      <main className="flex-1 min-w-0 flex flex-col min-h-dvh">
        {/* Top Sticky Header */}
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500">
              Inspection Oversight &amp; Audit Studio
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 rounded-lg px-3 py-1.5 text-xs text-emerald-800 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Independent Compliance Verified</span>
            </div>

            <button
              onClick={() => onNavigate('/')}
              className="text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Learner Portal →
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

export default InspectorLayout;
