import React from 'react';
import { Home, Compass, BookOpen, GraduationCap, Laptop } from 'lucide-react';
import './NotFound.css';

/**
 * InGage EduTech LMS – Unique Education-Themed 404 Error Page
 * Theme: "Lost in the Learning Universe"
 * 
 * Works with both React Router (`<Route path="*" element={<NotFound />} />`)
 * and the app's custom history router (`onNavigate={navigate}`).
 */
export const NotFound = ({ onNavigate, navigate: propNavigate }) => {
  // Graceful unified navigation handler supporting React Router & App onNavigate
  const handleNavigate = (path) => {
    if (typeof onNavigate === 'function') {
      onNavigate(path);
    } else if (typeof propNavigate === 'function') {
      propNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <div className="lms-not-found-container flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
      {/* Soft Ambient Background Orbs */}
      <div className="lms-ambient-glow-1" aria-hidden="true" />
      <div className="lms-ambient-glow-2" aria-hidden="true" />

      <div className="relative z-10 max-w-2xl w-full mx-auto text-center flex flex-col items-center">
        {/* Prominent, stylish 404 number */}
        <div className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tight bg-gradient-to-r from-[#151B45] via-[#315FEA] to-[#6941E8] bg-clip-text text-transparent select-none mb-3">
          404
        </div>

        {/* Main Content */}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#151B45] tracking-tight leading-snug">
          Oops! You've Lost Your Learning Path.
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal max-w-lg">
          The page you're looking for seems to have gone on a learning break. Don't worry, your learning journey is still waiting for you!
        </p>

        {/* Action Navigation Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full">
          {/* Primary Action Button: Back to Home */}
          <button
            type="button"
            onClick={() => handleNavigate('/')}
            className="lms-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm cursor-pointer shadow-lg active:scale-95"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          {/* Secondary Action Button: Explore Courses */}
          <button
            type="button"
            onClick={() => handleNavigate('/courses')}
            className="lms-btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm cursor-pointer active:scale-95"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Courses</span>
          </button>
        </div>

        {/* Popular Learning Paths Quick Links */}
        <div className="mt-12 pt-6 border-t border-slate-200/70 w-full max-w-md">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">
            Explore Popular Learning Tracks
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleNavigate('/careers')}
              className="lms-quick-link-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#315FEA]" />
              <span>Careers & Roles</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/internship')}
              className="lms-quick-link-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <Laptop className="w-3.5 h-3.5 text-[#6941E8]" />
              <span>Internships</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/credential-edge')}
              className="lms-quick-link-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#315FEA]" />
              <span>Credential Edge</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
