import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Briefcase,
  Rocket,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Database,
  Palette,
  Shield,
  ShieldCheck,
  BadgeCheck,
  Route,
  SlidersHorizontal,
  HelpCircle,
  ChevronDown,
  MessageSquare,
  Laptop,
  Target,
  Zap,
  Users,
  Award,
  GraduationCap,
  Star,
  Compass,
  UserCheck,
  Building2
} from 'lucide-react';
import { getJobRoles, JobRoleDto } from '../api/careerApi';
import { getAccessibleImageUrl } from '../api/authApi';
import { JobRoleCourseCard } from '../components/JobRoleCourseCard';
import { LearningDomains } from '../components/LearningDomains';
import { ScrollReveal } from '../components/ScrollReveal';
import {
  getSocialProof,
  getLocalSocialProof,
  onSocialProofUpdated,
  PRESET_PARTNER_LOGOS,
  HiringPartnerItem,
} from '../api/socialProofApi';
import {
  getMissionData,
  getLocalMissionData,
  onMissionUpdated,
  MissionSectionData,
} from '../api/missionApi';

interface LandingPageProps {
  onNavigate: (path: string, param?: string) => void;
}

interface InteractivePathCardProps {
  id: string;
  theme: 'lime' | 'purple' | 'blue';
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  subtitleColor: string;
  badge?: string;
  description: string;
  items: string[];
  buttonText: string;
  buttonClass: string;
  onAction: () => void;
}

function InteractivePathCard({
  id,
  theme,
  icon,
  iconBg,
  title,
  subtitle,
  subtitleColor,
  badge,
  description,
  items,
  buttonText,
  buttonClass,
  onAction
}: InteractivePathCardProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, active: false });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    // Smooth 3D tilt calculation
    const rotateX = Number((((y - centerY) / centerY) * -5.5).toFixed(2));
    const rotateY = Number((((x - centerX) / centerX) * 5.5).toFixed(2));
    setMousePos({ x, y, active: true });
    setTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0, active: false });
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const themeStyles = {
    lime: {
      border: 'border-lime-200/90 hover:border-lime-400',
      shadow: 'hover:shadow-[0_22px_45px_rgba(132,204,22,0.22)]',
      glowRgba: 'rgba(132, 204, 22, 0.18)',
      checkColor: 'text-lime-600',
      pillBg: 'bg-lime-50 text-lime-700 border-lime-200/80',
    },
    purple: {
      border: 'border-purple-200/90 hover:border-purple-400',
      shadow: 'hover:shadow-[0_22px_45px_rgba(147,51,234,0.22)]',
      glowRgba: 'rgba(147, 51, 234, 0.18)',
      checkColor: 'text-purple-600',
      pillBg: 'bg-purple-50 text-purple-700 border-purple-200/80',
    },
    blue: {
      border: 'border-blue-200/90 hover:border-blue-400',
      shadow: 'hover:shadow-[0_22px_45px_rgba(37,99,235,0.22)]',
      glowRgba: 'rgba(37, 99, 235, 0.18)',
      checkColor: 'text-blue-600',
      pillBg: 'bg-blue-50 text-blue-700 border-blue-200/80',
    }
  }[theme];

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onAction}
      style={{
        transform: mousePos.active
          ? `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translateY(-8px)`
          : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
        transition: mousePos.active
          ? 'transform 0.1s ease-out, box-shadow 0.2s ease-out'
          : 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.45s ease-out'
      }}
      className={`group relative bg-white rounded-3xl p-8 border ${themeStyles.border} shadow-sm ${themeStyles.shadow} flex flex-col justify-between overflow-hidden cursor-pointer select-none`}
    >
      {/* Interactive cursor spotlight glow effect */}
      {mousePos.active && (
        <div
          className="pointer-events-none absolute -inset-px rounded-3xl opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(380px circle at ${mousePos.x}px ${mousePos.y}px, ${themeStyles.glowRgba}, transparent 70%)`
          }}
        />
      )}

      {/* Ambient decorative corner gradient */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-gray-50/80 to-transparent rounded-tr-3xl -z-10 pointer-events-none" />

      <div>
        <div className="flex items-center justify-between gap-3.5 mb-5">
          <div className="flex items-center gap-3.5">
            <div className={`w-14 h-14 rounded-2xl ${iconBg} text-white flex items-center justify-center shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
              {icon}
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 group-hover:text-gray-950 transition-colors">
                {title}
              </h3>
              <p className={`text-sm font-semibold ${subtitleColor}`}>
                {subtitle}
              </p>
            </div>
          </div>
          {badge && (
            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${themeStyles.pillBg}`}>
              {badge}
            </span>
          )}
        </div>

        <p className="text-gray-600 text-sm leading-relaxed mb-6">
          {description}
        </p>

        <ul className="space-y-3 mb-8">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-gray-700">
              <CheckCircle2 className={`w-5 h-5 ${themeStyles.checkColor} shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-110`} />
              <span className="leading-snug">{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        id={id}
        onClick={(e) => {
          e.stopPropagation();
          onAction();
        }}
        className={`w-full py-3.5 px-6 rounded-xl ${buttonClass} text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-xs group-hover:shadow-md cursor-pointer active:scale-[0.98]`}
      >
        <span>{buttonText}</span>
        <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
      </button>
    </div>
  );
}

const HIRING_PARTNERS = [
  {
    name: 'Google',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-label="Google">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.13C3.26 21.36 7.35 24 12 24z" />
        <path fill="#FBBC05" d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.25C.45 8.15 0 9.99 0 12s.45 3.85 1.25 5.43l4.03-3.14z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.57l4.03 3.14c.95-2.83 3.6-4.96 6.72-4.96z" />
      </svg>
    )
  },
  {
    name: 'Amazon',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-label="Amazon">
        <path fill="#232F3E" d="M13.94 13.57c-1.1.96-2.54 1.48-4.04 1.48-3.08 0-5.17-2.02-5.17-5.02 0-3.1 2.18-5.12 5.37-5.12 2.8 0 4.6 1.6 4.86 3.9h-2.1c-.2-1.3-1.2-2.1-2.76-2.1-1.88 0-3.16 1.34-3.16 3.32 0 1.95 1.25 3.25 3.06 3.25 1.15 0 2.22-.5 2.97-1.44l1.06 1.73z"/>
        <path fill="#FF9900" d="M18.8 17.1C13.5 21 6.5 20.3 2 17.2c-.3-.2 0-.6.3-.4 4.3 2.5 11 3.1 16 .8.4-.2.8.2.5.5z"/>
        <path fill="#FF9900" d="M19.9 15.6c-.3-.4-1.9-.2-2.8-.1-.2 0-.3-.2-.1-.3 1.1-.9 3.1-1.1 3.4-.7.4.4-.1 2.3-1.1 3.3-.2.2-.3.1-.2-.1.6-.7.9-1.7.8-2.1z"/>
      </svg>
    )
  },
  {
    name: 'Microsoft',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" aria-label="Microsoft">
        <rect x="1" y="1" width="9" height="9" fill="#F25022" rx="0.5" />
        <rect x="11" y="1" width="9" height="9" fill="#7FBA00" rx="0.5" />
        <rect x="1" y="11" width="9" height="9" fill="#00A4EF" rx="0.5" />
        <rect x="11" y="11" width="9" height="9" fill="#FFB900" rx="0.5" />
      </svg>
    )
  },
  {
    name: 'Meta',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#0668E1" aria-label="Meta">
        <path d="M12 15.5c-1.5 2.1-3.3 3.5-5.3 3.5C3.4 19 1 16.2 1 12.8 1 9.4 3.4 6.5 6.7 6.5c2.1 0 3.9 1.4 5.3 3.5 1.4-2.1 3.2-3.5 5.3-3.5 3.3 0 5.7 2.9 5.7 6.3 0 3.4-2.4 6.2-5.7 6.2-2 0-3.8-1.4-5.3-3.5zm0-2.3c1.3-2 2.6-3.4 4.5-3.4 2 0 3.4 1.7 3.4 3.9 0 2.2-1.4 3.9-3.4 3.9-1.9 0-3.2-1.4-4.5-3.4zm-1.8 0C8.9 15.2 7.6 16.6 5.7 16.6c-2 0-3.4-1.7-3.4-3.9 0-2.2 1.4-3.9 3.4-3.9 1.9 0 3.2 1.4 4.5 3.4z" />
      </svg>
    )
  },
  {
    name: 'NVIDIA',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#76B900" aria-label="NVIDIA">
        <path d="M8.9 7.8c-.8.2-1.5.5-2.2.9C4.8 9.9 3.5 12 3.5 14.3c0 3.5 2.8 6.4 6.3 6.4 3.4 0 6.1-2.6 6.3-5.9h-2.1c-.2 2.2-2 3.9-4.2 3.9-2.4 0-4.3-1.9-4.3-4.3 0-1.7 1-3.2 2.5-3.9.7-.3 1.4-.5 2.2-.5v-2.2zm4.3 0v2.2c1.7.3 3 1.8 3 3.6 0 2-1.6 3.6-3.6 3.6-.5 0-1-.1-1.4-.3v2.2c.5.1 1 .2 1.4.2 3.2 0 5.8-2.6 5.8-5.7 0-2.8-2-5.2-4.7-5.6h-.5zm-4.3-4.6c-1.7.2-3.3.8-4.7 1.8C1.5 6.8 0 9.8 0 13.1c0 5.4 4.4 9.9 9.9 9.9 4.9 0 9-3.6 9.7-8.3h-2.2c-.7 3.6-3.8 6.3-7.5 6.3-4.3 0-7.8-3.4-7.8-7.8 0-3 1.7-5.6 4.2-6.8 1-.5 2.2-.9 3.6-.9V3.2z" />
      </svg>
    )
  },
  {
    name: 'Apple',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#1E293B" aria-label="Apple">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.74 1.03-1.76.92-2.79-.89.04-1.98.6-2.61 1.34-.56.64-1.04 1.68-.91 2.69 1 .08 2-.51 2.6-1.24z"/>
      </svg>
    )
  },
  {
    name: 'IBM',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#0F62FE" aria-label="IBM">
        <path d="M2 3h4v2H2zm6 0h8v2H8zm10 0h4v2h-4zM2 7h4v2H2zm6 0h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2zm2 0h4v2h-4zM2 11h4v2H2zm6 0h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2zm2 0h4v2h-4zM2 15h4v2H2zm6 0h2v2H8zm4 0h2v2h-2zm4 0h2v2h-2zm2 0h4v2h-4zM2 19h4v2H2zm6 0h8v2H8zm10 0h4v2h-4z"/>
      </svg>
    )
  },
  {
    name: 'Intel',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#0068B5" aria-label="Intel">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1.8 14.5h-1.5V9.5h1.5v7zm-.75-8.2c-.5 0-.9-.4-.9-.9s.4-.9.9-.9.9.4.9.9-.4.9-.9.9zm6.3 8.2h-1.5v-3.7c0-.9-.3-1.5-1.2-1.5-.7 0-1.1.5-1.3.9v4.3H10.3V9.5h1.4v1.1c.4-.7 1.2-1.2 2.2-1.2 1.6 0 2.8 1 2.8 3v4.1z"/>
      </svg>
    )
  },
  {
    name: 'Adobe',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#FA0F00" aria-label="Adobe">
        <path d="M13.96 3h8.04v18l-8.04-18zm-3.92 0H2v18l8.04-18zm2 8.44l3.64 8.56h-2.52l-1.08-2.68H9.96l2.08-5.88z" />
      </svg>
    )
  },
  {
    name: 'Salesforce',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#00A1E0" aria-label="Salesforce">
        <path d="M19.4 9.1c-.6-2.5-2.8-4.3-5.5-4.3-1.6 0-3 .6-4 1.7-1.1-.9-2.5-1.4-4-1.4-3.5 0-6.4 2.9-6.4 6.4 0 .4 0 .8.1 1.2C-1.8 14.4.2 17 3.5 17.5c.3 0 .7.1 1 .1h14.8c2.6 0 4.7-2.1 4.7-4.7 0-2.2-1.6-4.1-3.6-4.6z"/>
      </svg>
    )
  }
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [roles, setRoles] = useState<JobRoleDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Dynamic Social Proof & Hiring Partners (Editable by Admin)
  const [socialProof, setSocialProof] = useState(getLocalSocialProof());

  // Dynamic Our Mission & Foundation Section Image & Content (Editable by Admin)
  const [mission, setMission] = useState<MissionSectionData>(getLocalMissionData());

  useEffect(() => {
    getSocialProof().then((res) => {
      if (res) setSocialProof(res);
    });
    const unsubscribeSocial = onSocialProofUpdated((updated) => {
      setSocialProof(updated);
    });

    getMissionData().then((res) => {
      if (res) setMission(res);
    });
    const unsubscribeMission = onMissionUpdated((updated) => {
      setMission(updated);
    });

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'ingage_mission_section_data_v1') {
        setMission(getLocalMissionData());
      }
      if (e.key === 'ingage_social_proof_data_v1') {
        setSocialProof(getLocalSocialProof());
      }
    };
    window.addEventListener('storage', handleStorageSync);

    return () => {
      unsubscribeSocial();
      unsubscribeMission();
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const renderPartnerLogo = (partner: HiringPartnerItem) => {
    if (partner.logoUrl) {
      return (
        <img
          src={getAccessibleImageUrl(partner.logoUrl) || partner.logoUrl}
          alt={partner.name}
          className="w-4 h-4 object-contain shrink-0"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }
    const key = partner.presetKey?.toLowerCase();
    if (key && PRESET_PARTNER_LOGOS[key]) {
      return PRESET_PARTNER_LOGOS[key].logo;
    }
    return <Building2 className="w-4 h-4 text-slate-500 shrink-0" />;
  };

  const fetchRoles = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const data = await getJobRoles();
      setRoles(data);
    } catch (err) {
      console.error('Failed to fetch job roles:', err);
      if (!silent) {
        setError('Failed to load career paths. Please try again.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchRoles(false);

    // Auto-sync whenever admin publishes or updates courses or careers without flashing skeletons
    const handleSync = () => {
      fetchRoles(true);
    };
    window.addEventListener('ingage_career_sync', handleSync);
    window.addEventListener('ingage_curriculum_sync', handleSync);
    window.addEventListener('ingage_course_published', handleSync);
    window.addEventListener('ingage_curriculum_updated', handleSync);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ingage_course_sync' || e.key === 'ingage_curriculum_sync') {
        fetchRoles(true);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('ingage_career_sync', handleSync);
      window.removeEventListener('ingage_curriculum_sync', handleSync);
      window.removeEventListener('ingage_course_published', handleSync);
      window.removeEventListener('ingage_curriculum_updated', handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const getRoleIcon = (iconName?: string) => {
    switch (iconName) {
      case 'BarChart3':
        return <BarChart3 className="w-5 h-5 text-lime-600" />;
      case 'Database':
        return <Database className="w-5 h-5 text-lime-600" />;
      case 'TrendingUp':
        return <TrendingUp className="w-5 h-5 text-lime-600" />;
      case 'Palette':
        return <Palette className="w-5 h-5 text-lime-600" />;
      case 'Shield':
        return <Shield className="w-5 h-5 text-lime-600" />;
      case 'Briefcase':
        return <Briefcase className="w-5 h-5 text-lime-600" />;
      default:
        return <Laptop className="w-5 h-5 text-lime-600" />;
    }
  };

  return (
    <div className="w-full bg-[#F5F7FA] text-[#172B4D]">
      {/* 1. HERO SECTION (Full-Bleed Behind Navbar, Fitting 100dvh Cleanly) */}
      <section
        aria-label="InGage LMS Hero"
        style={{
          backgroundImage: "url('/hero-forward-bg.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        }}
        className="relative w-full -mt-[64px] sm:-mt-[74px] lg:-mt-[78px] min-h-[100dvh] flex flex-col justify-between overflow-hidden"
      >
        {/* Subtle transparent overlay for white text contrast while keeping natural grass & sky visible */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/10 via-slate-950/25 to-slate-950/35 pointer-events-none"
        />

        {/* Centered Hero Content (padded below floating navbar) */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-6 sm:pt-28 sm:pb-8 text-center">
          <ScrollReveal variant="blur-clear" duration={750}>
            <h1 className="text-3xl min-[400px]:text-4xl sm:text-5xl lg:text-[56px] xl:text-[62px] font-extrabold text-white tracking-tight leading-[1.12] drop-shadow-[0_2px_18px_rgba(0,0,0,0.32)]">
              Learn skills that actually move you forward.
            </h1>
          </ScrollReveal>

          <ScrollReveal variant="fade-up" delay={120} duration={700}>
            <p className="mt-4 sm:mt-5 text-sm sm:text-base lg:text-lg text-white/90 font-normal leading-relaxed max-w-xl mx-auto drop-shadow-[0_1px_12px_rgba(0,0,0,0.4)]">
              Explore new skills, follow clear learning paths, and grow at your own pace without pressure.
            </p>
          </ScrollReveal>

          <ScrollReveal variant="fade-up" delay={200} duration={700}>
            <div className="mt-7 sm:mt-8 flex justify-center">
              <button
                id="hero-explore-courses-btn"
                type="button"
                onClick={() => {
                  const el = document.getElementById('explore-domains-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onNavigate('/careers');
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-white hover:bg-slate-100 text-[#172B4D] font-semibold text-sm sm:text-base shadow-[0_10px_28px_rgba(0,0,0,0.22)] transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] cursor-pointer group"
              >
                <span>Explore Career Tracks</span>
                <ArrowRight className="w-4 h-4 text-[#172B4D] group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </ScrollReveal>
        </div>

        {/* Social Proof & Hiring Partners Trust Strip Inside Hero Background */}
        <div className="relative z-10 w-full py-4 sm:py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-5">
            {/* Social Proof: Avatars & Reviews */}
            <ScrollReveal variant="fade-up" delay={80} duration={650}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                <div className="flex items-center">
                  <div className="flex -space-x-2.5">
                    {(socialProof?.avatars && socialProof.avatars.length > 0
                      ? socialProof.avatars
                      : [
                          '/student-woman.jpg',
                          '/student-man.jpg',
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop',
                          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop',
                        ]
                    ).slice(0, 4).map((avatarUrl, idx) => (
                      <img
                        key={idx}
                        className="inline-block h-10 w-10 rounded-full object-cover shadow-md"
                        src={getAccessibleImageUrl(avatarUrl) || avatarUrl}
                        alt={`Student ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = idx % 2 === 0 ? '/student-woman.jpg' : '/student-man.jpg';
                        }}
                      />
                    ))}
                    <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-[#172B4D] text-white text-xs font-bold shadow-md">
                      {socialProof?.avatarBadgeText || '+10k'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center text-amber-400">
                      {Array.from({ length: Math.min(5, Math.max(1, socialProof?.starCount ?? 5)) }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-sm font-bold text-white drop-shadow-xs">
                      {socialProof?.rating || '4.7'}{socialProof?.ratingMax || '/5'}
                    </span>
                  </div>
                  <p className="text-xs text-white/90 font-medium mt-0.5 drop-shadow-xs">
                    {socialProof?.reviewCountText || 'From 10,000+ reviews'} • {socialProof?.alumniText || 'Alumni hired at Google, Amazon, Microsoft & Infosys'}
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Hiring Partners Bar with Infinite Marquee Motion */}
            <ScrollReveal variant="fade-up" delay={140} duration={700} className="w-full lg:max-w-xl overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5">
                <div className="shrink-0 flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider pr-1 sm:pr-3 sm:border-r sm:border-white/25">
                  <span className="w-2 h-2 rounded-full bg-[#8DB600] animate-pulse shrink-0" />
                  <span className="whitespace-nowrap">{socialProof?.partnerLabel || 'HIRING PARTNERS:'}</span>
                </div>

                <div className="relative overflow-hidden w-full marquee-mask">
                  <div className="animate-marquee flex items-center gap-2.5 py-1 select-none">
                    {/* Set 1 */}
                    {(socialProof?.partners && socialProof.partners.length > 0
                      ? socialProof.partners
                      : [
                          { id: 'p-ms', name: 'Microsoft', presetKey: 'microsoft' },
                          { id: 'p-meta', name: 'Meta', presetKey: 'meta' },
                          { id: 'p-nv', name: 'NVIDIA', presetKey: 'nvidia' },
                          { id: 'p-ap', name: 'Apple', presetKey: 'apple' },
                          { id: 'p-inf', name: 'Infosys', presetKey: 'infosys' },
                          { id: 'p-goog', name: 'Google', presetKey: 'google' },
                          { id: 'p-amz', name: 'Amazon', presetKey: 'amazon' },
                        ]
                    ).map((partner, pIdx) => (
                      <div
                        key={`hp1-${partner.id || pIdx}-${pIdx}`}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 text-[#172B4D] border border-white/60 shadow-xs text-xs font-semibold shrink-0 transition-transform hover:scale-105"
                      >
                        {renderPartnerLogo(partner)}
                        <span className={partner.name?.toLowerCase() === 'infosys' ? 'text-[#007CC3]' : 'text-[#172B4D]'}>
                          {partner.name}
                        </span>
                      </div>
                    ))}

                    {/* Set 2 (Duplicate for continuous loop) */}
                    {(socialProof?.partners && socialProof.partners.length > 0
                      ? socialProof.partners
                      : [
                          { id: 'p-ms', name: 'Microsoft', presetKey: 'microsoft' },
                          { id: 'p-meta', name: 'Meta', presetKey: 'meta' },
                          { id: 'p-nv', name: 'NVIDIA', presetKey: 'nvidia' },
                          { id: 'p-ap', name: 'Apple', presetKey: 'apple' },
                          { id: 'p-inf', name: 'Infosys', presetKey: 'infosys' },
                          { id: 'p-goog', name: 'Google', presetKey: 'google' },
                          { id: 'p-amz', name: 'Amazon', presetKey: 'amazon' },
                        ]
                    ).map((partner, pIdx) => (
                      <div
                        key={`hp2-${partner.id || pIdx}-${pIdx}`}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 text-[#172B4D] border border-white/60 shadow-xs text-xs font-semibold shrink-0 transition-transform hover:scale-105"
                      >
                        {renderPartnerLogo(partner)}
                        <span className={partner.name?.toLowerCase() === 'infosys' ? 'text-[#007CC3]' : 'text-[#172B4D]'}>
                          {partner.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE LEARNING DOMAINS */}
      <LearningDomains
        roles={roles}
        loading={loading}
        onCardClick={(domainName) =>
          onNavigate(`/domains?step=stage&domain=${encodeURIComponent(domainName)}`)
        }
      />

      {/* 4. WHY CHOOSE INGAGE LMS */}
      <section id="why-choose-ingage-lms" className="py-20 sm:py-28 bg-[#F5F7FA] border-t border-[#172B4D]/8 w-full scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal variant="fade-up" duration={700}>
            <h2 className="text-3xl sm:text-4xl lg:text-4.5xl font-black text-[#172B4D] tracking-tight">
              Why Choose <span className="text-[#8DB600]">Ingage</span> <span className="text-[#172B4D]">LMS</span>
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
              Designed for professionals who want to advance their careers with targeted, practical learning
            </p>
          </ScrollReveal>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7 text-left">
            {[
              {
                title: 'Role-Specific Learning',
                desc: 'Every course is tailored to your job role, ensuring you learn exactly what you need to excel in your position.',
                icon: UserCheck,
                ctaLabel: 'Explore Role Tracks',
                targetPath: '/careers',
              },
              {
                title: 'Fast-Track Your Career',
                desc: 'Our accelerated learning paths help you master essential skills in weeks, not years, getting you job-ready faster.',
                icon: Zap,
                ctaLabel: 'Browse Career Paths',
                targetPath: '/domains',
              },
              {
                title: 'Learn from Experts',
                desc: 'Get guidance from industry professionals who have walked the path and know what it takes to succeed.',
                icon: GraduationCap,
                ctaLabel: 'View Flagship Programs',
                targetPath: '/programs',
              },
              {
                title: 'Recognized Certifications',
                desc: 'Earn industry-recognized certificates that validate your skills and boost your professional credibility.',
                icon: Award,
                ctaLabel: 'Explore Credentials',
                targetPath: '/credential-edge',
              }
            ].map((feature, idx) => (
              <ScrollReveal
                key={idx}
                variant="scale-up"
                staggerIndex={idx}
                staggerStep={100}
                duration={700}
                className="flex"
              >
                <div className="group w-full bg-white rounded-2xl sm:rounded-3xl p-7 sm:p-8 border border-[#172B4D]/8 shadow-[0_4px_24px_rgba(23,43,77,0.03)] hover:shadow-[0_14px_34px_rgba(23,43,77,0.09)] hover:border-lime-300/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-lime-50 text-[#8DB600] border border-lime-200/60 flex items-center justify-center mb-6 shadow-2xs group-hover:bg-[#172B4D] group-hover:text-white group-hover:border-[#172B4D] transition-colors duration-300">
                      <feature.icon className="w-6 h-6 stroke-[2]" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#172B4D] tracking-tight mb-2.5">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed font-normal">
                      {feature.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(feature.targetPath)}
                    className="mt-6 pt-4 border-t border-slate-100 inline-flex items-center justify-between w-full text-xs sm:text-sm font-bold text-[#172B4D] hover:text-[#6F9300] transition-colors cursor-pointer"
                  >
                    <span>{feature.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 text-[#8DB600] transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal variant="fade-up" duration={700} delay={150}>
            <div className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/careers')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#172B4D] hover:bg-[#0F1E38] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
              >
                <span>Explore All Career Tracks</span>
                <ArrowRight className="w-4 h-4 text-[#B5E61D]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/domains')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-lime-50/70 text-[#172B4D] border border-[#172B4D]/15 hover:border-[#8DB600] text-sm font-bold transition-all cursor-pointer"
              >
                <span>Start Guided Course Finder</span>
                <ArrowRight className="w-4 h-4 text-[#8DB600]" />
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 5. OUR MISSION & FOUNDATION (Dynamically Editable by Admin with Upload & URL Options) */}
      <section id="how-it-works-section" className="py-20 sm:py-28 bg-white w-full scroll-mt-20 border-t border-[#172B4D]/8 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left Image Column */}
            <ScrollReveal variant="fade-left" duration={800} className="lg:col-span-5 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-[0_12px_40px_rgba(23,43,77,0.08)] border border-[#172B4D]/10 bg-[#F5F7FA]">
                <img
                  src={getAccessibleImageUrl(mission.imageUrl) || mission.imageUrl || '/education-industry-mission.jpg'}
                  alt={mission.altText || 'Bridging the Gap Between Education and Industry'}
                  loading="eager"
                  className="w-full h-auto object-cover block transition-transform duration-500 hover:scale-[1.02]"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=900&auto=format&fit=crop';
                  }}
                />
              </div>
            </ScrollReveal>

            {/* Right Content Column */}
            <ScrollReveal variant="fade-right" duration={800} delay={100} className="lg:col-span-7 space-y-6">
              {/* Eyebrow */}
              <div className="flex items-center gap-2 text-xs font-bold text-[#172B4D] uppercase tracking-wider">
                <Users className="w-4 h-4 text-[#8DB600]" />
                <span>{mission.eyebrow || 'OUR MISSION & FOUNDATION'}</span>
              </div>

              {/* Heading */}
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#172B4D] tracking-tight leading-[1.18]">
                {mission.title ? (
                  mission.title
                ) : (
                  <>
                    Bridging the Gap Between <span className="text-[#8DB600]">Education</span> <span className="text-[#172B4D]">and Industry</span>
                  </>
                )}
              </h2>

              {/* Paragraphs */}
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                {mission.description1 ||
                  'At InGage Technologies, we believe that quality education should go beyond theoretical knowledge. Our mission is to equip students with industry-relevant skills through structured training, practical learning, and technology-driven education.'}
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                {mission.description2 ||
                  'We design and deliver career-focused training programs across emerging technology domains, connecting academic learning with current industry requirements. Our focus is on building technical capabilities, developing problem-solving skills, and preparing learners for evolving career opportunities.'}
              </p>

              {/* 3 Pillars - Attractive Cards with Accent Lines & Hover Polish */}
              <div className="pt-6 border-t border-slate-100/90">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
                  {/* Card 1 */}
                  <div className="relative p-5 rounded-2xl bg-gradient-to-b from-white to-slate-50/60 border border-slate-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_rgba(20,59,125,0.08)] hover:border-lime-300/80 hover:-translate-y-1 transition-all duration-300 group overflow-hidden flex flex-col justify-between">
                    {/* Top Accent Gradient Line in InGage Logo Colors */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#143B7D] via-[#1E4E9E] to-[#8DB600] group-hover:h-1.5 transition-all duration-300" />

                    <div>
                      <div className="w-11 h-11 rounded-xl bg-lime-50 border border-lime-200/80 text-[#8DB600] flex items-center justify-center mb-3.5 group-hover:bg-[#143B7D] group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-2xs">
                        <ShieldCheck className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                      </div>
                      <h4 className="text-[15px] sm:text-base font-bold text-slate-900 mb-2 leading-snug group-hover:text-[#143B7D] transition-colors">
                        Industry-Aligned Curriculum
                      </h4>
                      <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed font-normal">
                        Training content designed around current technologies, industry trends, and professional skill requirements.
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between">
                      <span className="text-[11px] font-semibold tracking-wide text-[#143B7D] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600]" />
                        Industry Standard
                      </span>
                      <div className="w-8 h-1 rounded-full bg-slate-200 group-hover:w-12 group-hover:bg-[#8DB600] transition-all duration-300" />
                    </div>
                  </div>

                  {/* Card 2 */}
                  <div className="relative p-5 rounded-2xl bg-gradient-to-b from-white to-slate-50/60 border border-slate-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_rgba(20,59,125,0.08)] hover:border-lime-300/80 hover:-translate-y-1 transition-all duration-300 group overflow-hidden flex flex-col justify-between">
                    {/* Top Accent Gradient Line in InGage Logo Colors */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#143B7D] via-[#1E4E9E] to-[#8DB600] group-hover:h-1.5 transition-all duration-300" />

                    <div>
                      <div className="w-11 h-11 rounded-xl bg-lime-50 border border-lime-200/80 text-[#8DB600] flex items-center justify-center mb-3.5 group-hover:bg-[#143B7D] group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-2xs">
                        <svg className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="8.5" r="1.5" fill="currentColor" stroke="none" />
                          <circle cx="8.5" cy="14" r="1.5" fill="currentColor" stroke="none" />
                          <circle cx="15.5" cy="14" r="1.5" fill="currentColor" stroke="none" />
                        </svg>
                      </div>
                      <h4 className="text-[15px] sm:text-base font-bold text-slate-900 mb-2 leading-snug group-hover:text-[#143B7D] transition-colors">
                        Practical Skill Development
                      </h4>
                      <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed font-normal">
                        Realistic use cases, practical exercises, and project-based learning to strengthen technical capabilities.
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between">
                      <span className="text-[11px] font-semibold tracking-wide text-[#143B7D] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600]" />
                        Project Based
                      </span>
                      <div className="w-8 h-1 rounded-full bg-slate-200 group-hover:w-12 group-hover:bg-[#8DB600] transition-all duration-300" />
                    </div>
                  </div>

                  {/* Card 3 */}
                  <div className="relative p-5 rounded-2xl bg-gradient-to-b from-white to-slate-50/60 border border-slate-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_rgba(20,59,125,0.08)] hover:border-lime-300/80 hover:-translate-y-1 transition-all duration-300 group overflow-hidden flex flex-col justify-between">
                    {/* Top Accent Gradient Line in InGage Logo Colors */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#143B7D] via-[#1E4E9E] to-[#8DB600] group-hover:h-1.5 transition-all duration-300" />

                    <div>
                      <div className="w-11 h-11 rounded-xl bg-lime-50 border border-lime-200/80 text-[#8DB600] flex items-center justify-center mb-3.5 group-hover:bg-[#143B7D] group-hover:text-white group-hover:scale-105 transition-all duration-300 shadow-2xs">
                        <Rocket className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                      </div>
                      <h4 className="text-[15px] sm:text-base font-bold text-slate-900 mb-2 leading-snug group-hover:text-[#143B7D] transition-colors">
                        Career-Focused Training
                      </h4>
                      <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed font-normal">
                        Structured learning pathways that help students develop relevant skills and prepare for industry opportunities.
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between">
                      <span className="text-[11px] font-semibold tracking-wide text-[#143B7D] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600]" />
                        Job Ready
                      </span>
                      <div className="w-8 h-1 rounded-full bg-slate-200 group-hover:w-12 group-hover:bg-[#8DB600] transition-all duration-300" />
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS (4 Steps) */}
      <section id="how-it-works-steps" className="py-20 sm:py-28 bg-[#F5F7FA] border-t border-[#172B4D]/8 w-full scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollReveal variant="fade-up" duration={700}>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#172B4D] tracking-tight">
              How <span className="text-[#8DB600]">It</span> <span className="text-[#172B4D]">Works</span>
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 font-normal">
              Your journey to career growth in four simple steps
            </p>
          </ScrollReveal>

          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            {[
              {
                badge: '01',
                isSolid: true,
                title: 'Choose Your Role',
                desc: 'Browse our catalog and select the career path that matches your goals and aspirations.',
                tagIcon: SlidersHorizontal,
                tagText: 'Curated Pathways'
              },
              {
                badge: '02',
                isSolid: false,
                title: 'Follow Your Path',
                desc: 'Progress through curated modules designed specifically for your role at your own pace.',
                tagIcon: Route,
                tagText: 'Self-Paced Learning'
              },
              {
                badge: '03',
                isSolid: false,
                title: 'Earn Certifications',
                desc: 'Complete assessments and projects to earn recognized certificates that validate your expertise.',
                tagIcon: BadgeCheck,
                tagText: 'Accredited Badges'
              },
              {
                badge: '04',
                isSolid: true,
                title: 'Advance Your Career',
                desc: 'Apply your new skills immediately and unlock new opportunities in your professional journey.',
                tagIcon: TrendingUp,
                tagText: 'Career Acceleration'
              }
            ].map((step, idx) => (
              <ScrollReveal
                key={idx}
                variant="scale-up"
                staggerIndex={idx}
                staggerStep={100}
                duration={700}
                className="flex"
              >
                <div className="w-full bg-white rounded-3xl p-7 sm:p-8 border border-[#172B4D]/8 shadow-[0_4px_20px_rgba(23,43,77,0.03)] hover:shadow-[0_16px_36px_rgba(23,43,77,0.08)] hover:border-lime-300/80 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
                  <div>
                    {/* Number Badge */}
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-base mb-6 transition-all duration-300 shadow-2xs ${
                        step.isSolid
                          ? 'bg-[#172B4D] text-white group-hover:scale-105 group-hover:bg-[#0F1E38]'
                          : 'bg-lime-50 text-[#172B4D] border border-lime-200/80 group-hover:bg-[#172B4D] group-hover:text-white group-hover:scale-105'
                      }`}
                    >
                      {step.badge}
                    </div>

                    {/* Title */}
                    <h3 className="text-lg sm:text-xl font-bold text-[#172B4D] tracking-tight mb-2.5 group-hover:text-[#172B4D] transition-colors">
                      {step.title}
                    </h3>

                    {/* Description */}
                    <p className="text-sm text-slate-600 leading-relaxed font-normal mb-8">
                      {step.desc}
                    </p>
                  </div>

                  {/* Bottom Tag */}
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#172B4D] pt-2">
                    <step.tagIcon className="w-4 h-4 text-[#8DB600]" />
                    <span>{step.tagText}</span>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FREQUENTLY ASKED QUESTIONS (FAQ) */}
      <section id="faq-section" className="py-20 sm:py-28 bg-white w-full scroll-mt-20 border-t border-[#172B4D]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fade-up" duration={700} className="text-center max-w-3xl mx-auto">
            {/* Eyebrow Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5F7FA] border border-[#172B4D]/12 text-[#172B4D] text-xs font-bold uppercase tracking-wider mb-4 shadow-2xs">
              <HelpCircle className="w-4 h-4 text-[#8DB600]" />
              <span>FREQUENTLY ASKED QUESTIONS</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-4.5xl font-black text-[#172B4D] tracking-tight leading-tight">
              Got Questions? <span className="text-[#8DB600]">We&apos;ve Got</span> <span className="text-[#172B4D]">Answers.</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 font-normal leading-relaxed max-w-2xl mx-auto">
              Everything you need to know about InGage LMS career tracks, curriculum roadmaps, certifications, and placement assistance.
            </p>
          </ScrollReveal>

          {/* Accordion FAQ List */}
          <div className="mt-14 max-w-4xl mx-auto space-y-4 text-left">
            {[
              {
                q: 'What is InGage LMS and what makes it different from other platforms?',
                a: 'InGage LMS is an industry-aligned career enablement platform engineered by InGage EduTech. Unlike standard video tutorial libraries, InGage provides structured job-role tracks (such as Full-Stack AI & Cloud, UI/UX Product Design, 3D Modelling with Terran LIDAR, Cybersecurity, and Data Science). Each track features sequential phase roadmaps, practical hands-on capstone projects, mentor reviews, and verified placement support.'
              },
              {
                q: 'How do the Curriculum Roadmaps and Phases work?',
                a: 'Every career track is broken down into structured, sequential phases—starting from high-performance foundational architectures to distributed microservices, Generative AI agent systems, and enterprise production capstones. As you complete modules and pass hands-on assessments, your progress syncs in real time and unlocks verified milestone badges.'
              },
              {
                q: 'Are the certificates and digital badges recognized by industry employers?',
                a: 'Yes. Upon passing phase assessments and submitting your production capstone, you receive an officially recognized InGage Certification and accredited digital badges. These credentials showcase your verified practical competence, portfolio links, and technical skill mastery, and can be shared directly to LinkedIn and your resume.'
              },
              {
                q: 'Does InGage provide direct job placement assistance?',
                a: 'Yes! Our Career Compass tracks include comprehensive placement support: 1-on-1 resume optimization, portfolio reviews, technical mock interviews with senior industry leads, and direct interview referrals across our network of corporate hiring partners and tech organizations.'
              },
              {
                q: 'Can I learn at my own pace if I am a student or working professional?',
                a: 'Absolutely. All learning modules, technical documents, and HD video lessons are available 24/7. You can study at your own pace, bookmark lessons, pause and resume seamlessly across devices, and attend mentor office hours for live interactive guidance.'
              },
              {
                q: 'What are the prerequisites for enrolling in a Career Track?',
                a: 'Most of our flagship pathways—including Full Stack Engineering, UI/UX Product Design, and 3D Modelling—start from the ground up with foundational concepts and require no prior coding background. Intermediate pathways (such as Cybersecurity Defense) clearly specify recommended technical basics in their syllabus.'
              },
              {
                q: 'How do I receive help or mentor support when I get stuck?',
                a: 'Learners have multiple support channels: direct doubt clearance during mentor office hours, real-time discussions in our learner community, and detailed code reviews and feedback from industry mentors on all project submissions.'
              }
            ].map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <ScrollReveal key={idx} variant="fade-up" staggerIndex={idx} staggerStep={80} duration={650}>
                  <div
                    className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                      isOpen
                        ? 'bg-white border-[#172B4D]/35 shadow-[0_8px_25px_rgba(23,43,77,0.07)]'
                        : 'bg-[#F5F7FA] hover:bg-white border-[#172B4D]/10 hover:border-[#172B4D]/25 shadow-2xs'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-5 flex items-center justify-between text-left gap-4 cursor-pointer select-none transition-colors"
                    >
                      <span
                        className={`text-base sm:text-lg font-bold tracking-tight transition-colors ${
                          isOpen ? 'text-[#172B4D]' : 'text-[#172B4D] hover:text-[#26467A]'
                        }`}
                      >
                        {faq.q}
                      </span>
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                          isOpen
                            ? 'bg-[#172B4D] text-white rotate-180'
                            : 'bg-white border border-[#172B4D]/12 text-[#172B4D]/60'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4 transition-transform duration-300" />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-6 pt-1 text-sm text-slate-600 leading-relaxed font-normal border-t border-[#172B4D]/8">
                        {faq.a}
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          {/* Bottom Still Have Questions Support Card */}
          <ScrollReveal variant="scale-up" delay={100} duration={750}>
            <div className="mt-14 max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl bg-[#F5F7FA] border border-[#172B4D]/12 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#172B4D] text-white flex items-center justify-center shadow-sm shrink-0">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-bold text-[#172B4D]">
                    Still have questions about our programs?
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Our academic advisors and career mentors are here to guide your learning journey.
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigate('/careers')}
                className="px-6 py-3 rounded-xl bg-[#172B4D] hover:bg-[#0F1E38] text-white font-semibold text-sm transition-all shadow-sm hover:shadow-md cursor-pointer shrink-0"
              >
                Explore Career Tracks
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
