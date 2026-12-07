import React, { useState, useEffect } from 'react';
import { Play, ArrowRight, Sparkles, Sun, Moon } from 'lucide-react';

interface WelcomeBannerProps {
  studentName: string;
  onContinueLearning: () => void;
  continueText?: string;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({
  studentName,
  onContinueLearning,
  continueText = 'Continue Learning',
}) => {
  // Theme state: defaults to light (true black text) as requested by the user
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('ingage_welcome_banner_theme');
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    setIsDarkTheme((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ingage_welcome_banner_theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Determine time of day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const firstName = (studentName || 'Student').split(' ')[0];

  return (
    <div
      className={`relative rounded-[28px] overflow-hidden p-6 sm:p-8 lg:p-9 transition-all duration-300 ${
        isDarkTheme
          ? 'bg-gradient-to-r from-[#171447] via-[#2A2B75] to-[#2563EB] text-white shadow-[0_15px_35px_rgba(37,99,235,0.25)] border border-white/20'
          : 'bg-gradient-to-r from-white via-indigo-50/70 to-purple-50/80 text-black shadow-[0_15px_35px_rgba(99,102,241,0.12)] border border-indigo-100/80 backdrop-blur-xl'
      }`}
    >
      {/* Background ambient lighting and glow */}
      {isDarkTheme ? (
        <>
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-purple-500/30 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 right-10 w-80 h-80 bg-blue-400/25 rounded-full blur-3xl pointer-events-none" />
        </>
      ) : (
        <>
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-purple-200/50 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 right-10 w-80 h-80 bg-blue-200/50 rounded-full blur-3xl pointer-events-none" />
        </>
      )}

      {/* Subtle Star Sparkles */}
      <div className="absolute top-4 left-1/3 opacity-40 animate-pulse pointer-events-none">✨</div>
      <div className="absolute bottom-6 left-1/4 opacity-30 animate-pulse delay-500 pointer-events-none">✦</div>
      <div className="absolute top-10 right-1/3 opacity-30 animate-pulse delay-700 pointer-events-none">✧</div>

      {/* Theme Toggle Button in top right */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDarkTheme ? 'Switch to Light Theme (Black Text)' : 'Switch to Dark Theme'}
        className={`absolute top-4 right-4 z-20 p-2 rounded-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-semibold ${
          isDarkTheme
            ? 'bg-white/10 hover:bg-white/20 text-white/90 border border-white/20'
            : 'bg-white/80 hover:bg-white text-gray-700 border border-gray-200 shadow-xs'
        }`}
      >
        {isDarkTheme ? (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline text-[11px]">Light</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline text-[11px]">Dark</span>
          </>
        )}
      </button>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left: Text & CTA */}
        <div className="space-y-3 max-w-lg text-center md:text-left">
          {/* Greeting: Explicit black text in light theme to override global h1 color */}
          <h1
            className={`text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight font-sans leading-tight transition-colors ${
              isDarkTheme ? '!text-white' : '!text-black'
            }`}
            style={{ color: isDarkTheme ? '#FFFFFF' : '#000000' }}
          >
            {getGreeting()}, {firstName}!
          </h1>

          {/* Subtitle: Explicit black/dark gray text */}
          <p
            className={`text-sm sm:text-base font-semibold flex items-center justify-center md:justify-start gap-1.5 transition-colors ${
              isDarkTheme ? 'text-blue-100' : '!text-black'
            }`}
            style={{ color: isDarkTheme ? '#DBEAFE' : '#111827' }}
          >
            <span>Let's continue your learning journey today</span>
            <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" />
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={onContinueLearning}
              className={`inline-flex items-center gap-2.5 px-6 py-3 rounded-full active:scale-95 text-xs sm:text-sm font-bold shadow-lg hover:shadow-xl transition-all cursor-pointer group ${
                isDarkTheme
                  ? 'bg-white/20 hover:bg-white/30 text-white border border-white/40 backdrop-blur-md'
                  : 'bg-[#1E1B4B] hover:bg-[#312E81] text-white shadow-indigo-950/20'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center shadow-xs ${
                  isDarkTheme ? 'bg-white text-indigo-900' : 'bg-white/20 text-white'
                }`}
              >
                <Play className={`w-2.5 h-2.5 translate-x-0.5 ${isDarkTheme ? 'fill-indigo-900' : 'fill-white'}`} />
              </div>
              <span>{continueText}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Right: Premium 3D Student Illustration */}
        <div className="relative w-full max-w-[280px] sm:max-w-[320px] lg:max-w-[360px] h-48 sm:h-52 flex items-center justify-center shrink-0">
          <div className="relative w-full h-full flex items-center justify-center group">
            {/* Soft decorative shadow circle beneath illustration */}
            <div
              className={`absolute bottom-2 w-3/4 h-6 rounded-full blur-md pointer-events-none transition-colors ${
                isDarkTheme ? 'bg-indigo-950/60' : 'bg-indigo-900/15'
              }`}
            />

            {/* High-quality 3D Student Character Image */}
            <img
              src="/assets/my-learning/student_dashboard_welcome_3d.jpg"
              alt="Student Learning 3D Illustration"
              className="relative z-10 w-full h-full object-contain rounded-2xl drop-shadow-xl transform group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                // Fallback if needed
                const target = e.currentTarget;
                if (!target.src.includes('student_dashboard_welcome_3d_v2')) {
                  target.src = '/student_dashboard_welcome_3d.jpg';
                }
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
