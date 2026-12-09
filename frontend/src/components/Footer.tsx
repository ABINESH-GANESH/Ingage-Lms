import React from 'react';
import { ShieldCheck, ClipboardCheck } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface FooterProps {
  onNavigate: (path: string) => void;
}

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: 'https://www.facebook.com/Myingage/',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#1877F2" />
        <path
          d="M15.12 13.3l.44-2.89h-2.77V8.53c0-.79.39-1.56 1.63-1.56h1.26V4.51s-1.14-.2-2.24-.2c-2.28 0-3.77 1.38-3.77 3.89v2.21H7.13v2.89h2.54v7.01a10.2 10.2 0 0 0 3.12 0V13.3h2.33z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/@myingage',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
        <path
          d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"
          fill="#FF0000"
        />
        <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/ingage-technologies-pvt-ltd/posts/',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#0A66C2" />
        <path
          d="M7.65 18.2H5.15V9.9h2.5v8.3zM6.4 8.85a1.45 1.45 0 1 1 0-2.9 1.45 1.45 0 0 1 0 2.9zM19 18.2h-2.5v-4.05c0-.97-.02-2.21-1.35-2.21-1.35 0-1.56 1.05-1.56 2.14v4.12H11.1V9.9h2.4v1.13h.03c.33-.63 1.15-1.3 2.37-1.3 2.54 0 3.1 1.67 3.1 3.84v4.63z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/ingage_technologies/',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
        <defs>
          <linearGradient id="igFooterGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FEDA75" />
            <stop offset="25%" stopColor="#FA7E1E" />
            <stop offset="55%" stopColor="#D62976" />
            <stop offset="80%" stopColor="#962FBF" />
            <stop offset="100%" stopColor="#4F5BD5" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igFooterGrad)" />
        <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.65" />
        <circle cx="12" cy="12" r="2.75" fill="none" stroke="#FFFFFF" strokeWidth="1.65" />
        <circle cx="15.8" cy="8.2" r="0.9" fill="#FFFFFF" />
      </svg>
    ),
  },
];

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
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow InGage on ${item.name}`}
                  title={item.name}
                  className="w-9 h-9 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-lime-400/60"
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}

