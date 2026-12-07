import React, { useState } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { UserProfile } from '../types';
import {
  Menu,
  Bell,
  LogOut,
  ExternalLink,
  ChevronDown,
  Home,
  ChevronRight,
} from 'lucide-react';

export interface AdminLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentPath,
  onNavigate,
  currentUser,
  onLogout,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const formatBreadcrumb = (path: string) => {
    const clean = path.replace('/admin', '').replace(/^\//, '');
    if (!clean || clean === 'dashboard') return 'Dashboard';
    return clean.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans selection:bg-green-100 selection:text-green-900">
      {/* Deep Green InGage Admin Sidebar */}
      <AdminSidebar
        currentPath={currentPath}
        onNavigate={onNavigate}
        onLogout={onLogout}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ease-in-out ${
          collapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        {/* Crisp White Top Navbar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between gap-2 shadow-xs">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition md:hidden cursor-pointer shrink-0"
              aria-label="Open navigation drawer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden md:inline-flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer shrink-0"
              aria-label="Toggle sidebar collapse"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-sans select-none min-w-0">
              <button
                onClick={() => onNavigate('/admin')}
                className="text-slate-700 hover:text-blue-600 transition-colors p-1 -m-1 rounded-md hover:bg-slate-200/50 cursor-pointer flex items-center justify-center shrink-0"
                title="Admin Dashboard"
              >
                <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-slate-700 text-slate-700 hover:fill-blue-600 hover:text-blue-600 transition-colors" />
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden min-[360px]:inline-block" />
              <button
                onClick={() => onNavigate('/admin')}
                className="text-slate-600 hover:text-blue-600 font-medium transition-colors cursor-pointer hidden min-[360px]:inline-block shrink-0"
              >
                Admin
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-900 font-semibold truncate max-w-[100px] min-[375px]:max-w-[140px] sm:max-w-xs">
                {formatBreadcrumb(currentPath)}
              </span>
            </div>
          </div>

          {/* Right: Actions, Notifications, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Quick Switch to Learner Site */}
            <button
              onClick={() => onNavigate('/')}
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-green-50 text-slate-600 hover:text-green-700 border border-slate-200 hover:border-green-200 text-xs font-semibold transition-all cursor-pointer"
              title="Switch to Learner Portal"
            >
              <ExternalLink className="w-3.5 h-3.5 text-green-600" />
              <span>Learner View</span>
            </button>

            {/* Notification Bell with Green Badge */}
            <button
              onClick={() => onNavigate('/admin/activity')}
              className="relative p-2.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              title="Recent Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-green-600 ring-2 ring-white animate-pulse" />
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            {/* Admin Profile Display */}
            <div className="flex items-center gap-3 pl-1">
              <button
                type="button"
                onClick={() => onNavigate('/admin/profile')}
                className="flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-slate-100 transition-colors cursor-pointer text-left"
                title="Open My Learning & Profile"
              >
                <div className="w-9 h-9 rounded-xl bg-green-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shadow-green-950/20 overflow-hidden">
                  {currentUser?.avatarUrl || currentUser?.avatar || currentUser?.profileImage ? (
                    <img
                      src={currentUser.avatarUrl || currentUser.avatar || currentUser.profileImage}
                      alt={currentUser?.name || 'Admin'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'A'}</span>
                  )}
                </div>
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    {currentUser?.name || 'Admin'}
                  </span>
                  <span className="text-[11px] text-green-700 font-medium">
                    {currentUser?.role === 'ADMIN' ? 'Administrator' : currentUser?.role || 'Administrator'}
                  </span>
                </div>
              </button>

              {/* Logout button */}
              <button
                onClick={onLogout}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Dynamic Admin Page Container */}
        <main className="flex-1 bg-slate-50 p-4 sm:p-6 lg:p-8 pb-16 sm:pb-20">
          <div className="max-w-[1600px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
