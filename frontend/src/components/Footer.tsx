import React from 'react';
import { ShieldCheck, ClipboardCheck } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#172B4D] text-white pt-12 pb-8 mt-0 w-full border-t border-[#243D6B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-10 pb-10 border-b border-white/10">
          {/* Brand Info */}
          <ScrollReveal variant="fade-up" staggerIndex={0} staggerStep={90} duration={700} className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="bg-white px-3 py-1.5 rounded-xl shadow-xs inline-flex items-center">
                <img
                  src="/ingage-logo.png"
                  alt="InGage EduTech"
                  className="h-7 w-auto object-contain"
                />
              </div>
            </div>
            <p className="text-slate-300 text-sm leading-relaxed max-w-sm">
              Empowering professionals with role-based learning paths designed for real career growth.
            </p>
          </ScrollReveal>

          {/* Product Links */}
          <ScrollReveal variant="fade-up" staggerIndex={1} staggerStep={90} duration={700}>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Product</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button onClick={() => onNavigate('/careers')} className="hover:text-lime-400 transition-colors">
                  Learning Paths
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/careers')} className="hover:text-lime-400 transition-colors">
                  Certifications
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/employers')} className="hover:text-lime-400 transition-colors">
                  For Teams
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/projects')} className="hover:text-lime-400 transition-colors">
                  Projects Track
                </button>
              </li>
            </ul>
          </ScrollReveal>

          {/* Company Links */}
          <ScrollReveal variant="fade-up" staggerIndex={2} staggerStep={90} duration={700}>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Company</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/jobs')} className="hover:text-lime-400 transition-colors">
                  Careers
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/employers')} className="hover:text-lime-400 transition-colors">
                  Enterprise Solutions
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  Contact
                </button>
              </li>
            </ul>
          </ScrollReveal>

          {/* Support Links */}
          <ScrollReveal variant="fade-up" staggerIndex={3} staggerStep={90} duration={700}>
            <h4 className="text-sm font-semibold text-white tracking-wide uppercase mb-4">Support</h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  Help Center
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  Community
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  Privacy &amp; Security
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('/')} className="hover:text-lime-400 transition-colors">
                  Terms of Service
                </button>
              </li>
            </ul>
          </ScrollReveal>
        </div>

        {/* Portals Access Row */}
        <ScrollReveal variant="fade-up" delay={120} duration={700}>
          <div className="py-6 border-b border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-300 font-medium">
              INGAGE EDUTECH Authorized Staff &amp; Audit Portals:
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate('/admin-login')}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-100 hover:text-white border border-white/15 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-lime-500/50 cursor-pointer"
                title="Navigate to Administrator Login"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Admin Login</span>
              </button>
              <button
                onClick={() => onNavigate('/inspector-login')}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-100 hover:text-white border border-white/15 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer"
                title="Navigate to Quality Inspector Login"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Inspector Login</span>
              </button>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
            <div>© 2026 Ingage LMS. All rights reserved.</div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer transition-colors">
                f
              </span>
              <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer transition-colors">
                𝕏
              </span>
              <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer transition-colors">
                in
              </span>
              <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 cursor-pointer transition-colors">
                ✉
              </span>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}

