import React, { useState } from 'react';
import { InstructorSidebar } from './InstructorSidebar';
import { Menu } from 'lucide-react';
import { UserProfile } from '../types';
import { UserAvatar } from '../components/UserAvatar';

interface InstructorLayoutProps {
  currentPath: string;
  onNavigate: (path: string, param?: string) => void;
  currentUser?: UserProfile | null;
  children: React.ReactNode;
}

export const InstructorLayout: React.FC<InstructorLayoutProps> = ({
  currentPath,
  onNavigate,
  currentUser,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-[#F8FAFC]">
      <InstructorSidebar
        currentPath={currentPath}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="min-h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Open instructor menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-bold text-slate-800 font-['Plus_Jakarta_Sans'] truncate">
              Instructor Dashboard
            </h2>
            <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
              Active Faculty
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 pl-2 sm:pl-3 border-l border-slate-200">
              <UserAvatar
                name={currentUser?.name}
                email={currentUser?.email}
                avatarUrl={currentUser?.avatarUrl || currentUser?.avatar}
                size="sm"
                alt={currentUser?.name || 'Instructor'}
              />
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold text-slate-800 leading-tight">
                  {currentUser?.name || 'Instructor'}
                </p>
                <p className="text-xs text-slate-500 font-normal">Instructor</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto min-w-0">{children}</main>
      </div>
    </div>
  );
};
