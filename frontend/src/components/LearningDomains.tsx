import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  TrendingUp,
  Laptop,
  Clock,
  Sparkles,
  BarChart3,
  Database,
  Palette,
  Shield,
  Briefcase,
  Layers,
  Code,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Orbit,
  BookOpen,
  GraduationCap,
  Globe,
  Cpu,
  Cloud,
} from 'lucide-react';
import { getCareers, CareerDto, JobRoleDto } from '../api/careerApi';
import { getAccessibleImageUrl } from '../api/authApi';
import {
  DomainFlowConfigData,
  buildDomainGroups,
  getDomainFlowConfig,
  getLocalDomainFlowConfig,
  subscribeDomainFlowUpdated,
} from '../api/domainFlowApi';
import { isValidCareerItem } from '../data/domainFlowConfig';
import { ScrollReveal, ParallaxLayer } from './ScrollReveal';

// ---------------------------------------------------------------------------
// 3D ORBIT CARDS DATA (Matching user reference layout & courses)
// ---------------------------------------------------------------------------
export const DOMAIN_CARDS = [
  {
    id: 'fullstack-web',
    slug: 'full-stack-web-development',
    title: 'Full Stack Developer',
    subtitle: 'Career Track',
    description: 'Build enterprise-grade SaaS products with modern React, Node.js, and distributed clouds.',
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=800&auto=format&fit=crop',
    level: 'Intermediate',
    duration: '6 Months',
    trending: true,
    category: 'Software Engineering',
    iconName: 'code',
    accentColor: '#8DB600', // Ingage Lime Green
  },
  {
    id: 'cloud-architect',
    slug: 'cloud-solutions-architect',
    title: 'Cloud Solutions Architect',
    subtitle: 'Career Track',
    description: 'Architect scalable multi-cloud infrastructure, Kubernetes clusters, and microservices.',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop',
    level: 'Advanced',
    duration: '6 Months',
    trending: true,
    category: 'Cloud & DevOps',
    iconName: 'database',
    accentColor: '#38BDF8', // Sky Blue
  },
  {
    id: 'cybersecurity',
    slug: 'cybersecurity-defense-specialist',
    title: 'Cybersecurity Specialist',
    subtitle: 'Career Track',
    description: 'Threat hunting, SOC defensive workflows, zero-trust network defenses.',
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=800&auto=format&fit=crop',
    level: 'Intermediate',
    duration: '6 Months',
    trending: false,
    category: 'Cyber Security',
    iconName: 'shield',
    accentColor: '#06B6D4', // Cyan
  },
  {
    id: 'ai-machine-learning',
    slug: 'ai-machine-learning',
    title: 'AI & Generative LLM',
    subtitle: 'Career Track',
    description: 'Deploy deep neural networks, transformer LLMs, and real-time inference pipelines.',
    image: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?q=80&w=800&auto=format&fit=crop',
    level: 'Advanced',
    duration: '6 Months',
    trending: true,
    category: 'Artificial Intelligence',
    iconName: 'trending',
    accentColor: '#A855F7', // Violet
  },
  {
    id: 'cpp',
    slug: 'cpp',
    title: 'C++ Systems Architecture',
    subtitle: 'Career Track',
    description: 'Master high-performance systems, low-level architecture, and memory management.',
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=800&auto=format&fit=crop',
    level: 'Beginner to Advanced',
    duration: '6 Months',
    trending: true,
    category: 'Software Engineering',
    iconName: 'code',
    accentColor: '#315FEA', // Royal Blue
  },
  {
    id: 'ar-vr',
    slug: 'ar-vr',
    title: 'AR/VR Spatial Computing',
    subtitle: 'Career Track',
    description: 'Design spatial computing interactions and immersive 3D XR environments.',
    image: 'https://images.unsplash.com/photo-1592478411213-6153e4ebc07d?q=80&w=800&auto=format&fit=crop',
    level: 'Beginner to Advanced',
    duration: '6 Months',
    trending: true,
    category: 'Spatial Computing',
    iconName: 'layers',
    accentColor: '#8B5CF6', // Purple
  },
  {
    id: '3d-modelling',
    slug: '3d-modelling',
    title: '3D Modelling & XR Graphics',
    subtitle: 'Career Track',
    description: 'Master 3D asset generation, Terran LIDAR capture, and spatial rendering.',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
    level: 'Beginner to Advanced',
    duration: '6 Months',
    trending: true,
    category: '3D & Graphics',
    iconName: 'palette',
    accentColor: '#F97316', // Orange
  },
  {
    id: 'ui-ux-designer',
    slug: 'ui-ux-product-designer',
    title: 'UI/UX Product Designer',
    subtitle: 'Design Track',
    description: 'Craft human-centric digital interfaces, design systems, and rapid prototypes.',
    image: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?q=80&w=800&auto=format&fit=crop',
    level: 'Beginner to Advanced',
    duration: '6 Months',
    trending: false,
    category: 'Design & UX',
    iconName: 'palette',
    accentColor: '#EC4899', // Pink
  },
];

export interface LearningDomainsProps {
  roles?: JobRoleDto[] | any[];
  loading?: boolean;
  onCardClick?: (idOrSlug: string) => void;
  onAiChatClick?: () => void;
  showFloatingAiBubble?: boolean;
}

function getDomainFallbackImage(domainName: string, idx: number): string {
  const n = domainName.toLowerCase();
  if (n.includes('cloud') || n.includes('network')) {
    return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop';
  }
  if (n.includes('cyber') || n.includes('security')) {
    return 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=800&auto=format&fit=crop';
  }
  if (n.includes('ai') || n.includes('artificial') || n.includes('data') || n.includes('python')) {
    return 'https://images.unsplash.com/photo-1677442136019-21780efad99a?q=80&w=800&auto=format&fit=crop';
  }
  if (n.includes('design') || n.includes('creative') || n.includes('ui') || n.includes('ux')) {
    return 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?q=80&w=800&auto=format&fit=crop';
  }
  if (n.includes('c program') || n.includes('c++') || n.includes('software') || n.includes('full stack')) {
    return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=800&auto=format&fit=crop';
  }
  return DOMAIN_CARDS[idx % DOMAIN_CARDS.length]?.image || DOMAIN_CARDS[0].image;
}

// Helper to choose an appropriate icon for each domain/course
function getDomainCategoryIcon(iconNameOrCat?: string, colorClass = 'text-slate-950') {
  const name = String(iconNameOrCat || '').toLowerCase();
  if (name.includes('cloud') || name.includes('network')) {
    return <Cloud className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (name.includes('chart') || name.includes('bar') || name.includes('data')) {
    return <Database className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (name.includes('database') || name.includes('sql')) {
    return <Database className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (name.includes('trend') || name.includes('growth') || name.includes('ai') || name.includes('artificial')) {
    return <Cpu className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (
    name.includes('palette') ||
    name.includes('design') ||
    name.includes('creative') ||
    name.includes('ui') ||
    name.includes('ux') ||
    name.includes('art') ||
    name.includes('model')
  ) {
    return <Palette className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (
    name.includes('shield') ||
    name.includes('security') ||
    name.includes('cyber') ||
    name.includes('lock')
  ) {
    return <Shield className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (
    name.includes('briefcase') ||
    name.includes('business') ||
    name.includes('product') ||
    name.includes('lead')
  ) {
    return <Briefcase className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (
    name.includes('layer') ||
    name.includes('stack') ||
    name.includes('ar') ||
    name.includes('vr')
  ) {
    return <Layers className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  if (
    name.includes('code') ||
    name.includes('dev') ||
    name.includes('program') ||
    name.includes('software') ||
    name.includes('python') ||
    name.includes('cpp')
  ) {
    return <Code className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
  }
  return <Laptop className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClass}`} />;
}

export function LearningDomains({
  roles: propRoles,
  loading: propLoading,
  onCardClick,
  onAiChatClick,
  showFloatingAiBubble = false,
}: LearningDomainsProps) {
  const containerRef = useRef<HTMLElement>(null);
  const orbitContainerRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  const [liveCareers, setLiveCareers] = useState<CareerDto[]>([]);
  const [flowConfig, setFlowConfig] = useState<DomainFlowConfigData>(() => getLocalDomainFlowConfig());
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [activeFrontIndex, setActiveFrontIndex] = useState<number>(0);
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  // Auto-rotation physics state
  const rotationRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartRotationRef = useRef<number>(0);
  const lastDragTimeRef = useRef<number>(0);
  const lastDragXRef = useRef<number>(0);

  // Load live Technology Domains & Career groupings (synced with Admin Domain Flow edits)
  useEffect(() => {
    const loadDomainsData = () => {
      getCareers({ size: 100, sortBy: 'displayOrder', sortDir: 'asc' })
        .then((res) => {
          const valid = (res?.content || []).filter(isValidCareerItem);
          setLiveCareers(valid);
        })
        .catch((err) => {
          console.warn('LearningDomains: error fetching careers:', err);
        });

      getDomainFlowConfig()
        .then((cfg) => {
          if (cfg) setFlowConfig(cfg);
        })
        .catch(() => {});
    };

    loadDomainsData();

    const unsubFlow = subscribeDomainFlowUpdated((cfg) => {
      setFlowConfig(cfg);
      setFailedImages({});
    });
    const handleSync = () => loadDomainsData();
    window.addEventListener('ingage_career_sync', handleSync);
    window.addEventListener('ingage_curriculum_sync', handleSync);
    window.addEventListener('ingage_course_published', handleSync);

    return () => {
      unsubFlow();
      window.removeEventListener('ingage_career_sync', handleSync);
      window.removeEventListener('ingage_curriculum_sync', handleSync);
      window.removeEventListener('ingage_course_published', handleSync);
    };
  }, []);

  // Window resize handler
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Compute live Technology Domain cards matching Admin Domain Flow
  const coursesToDisplay = useMemo(() => {
    const groups = buildDomainGroups(liveCareers, flowConfig, false);
    if (groups.length > 0) {
      return groups.map((dom, idx) => {
        const fallbackAccent = DOMAIN_CARDS[idx % DOMAIN_CARDS.length]?.accentColor || '#8DB600';
        const fallbackImg = getDomainFallbackImage(dom.name, idx);
        const resolvedThumb = dom.thumbnail ? getAccessibleImageUrl(dom.thumbnail) : '';
        const useFallback = !resolvedThumb || Boolean(failedImages[dom.name]);

        return {
          id: dom.name,
          slug: dom.name,
          title: dom.name,
          subtitle: 'Technology Domain',
          description:
            dom.description ||
            (dom.sampleTitles.length > 0
              ? `Includes: ${dom.sampleTitles.join(', ')}`
              : 'Structured Beginner, Intermediate & Advanced stage tracks.'),
          image: useFallback ? fallbackImg : resolvedThumb,
          fallbackImage: fallbackImg,
          level: `${dom.count} ${dom.count === 1 ? 'Track' : 'Tracks'}`,
          duration: 'Choose Stage',
          trending: dom.count >= 2,
          category: dom.name,
          iconName: dom.name,
          accentColor: fallbackAccent,
        };
      });
    }

    // Initial fallback while careers load
    return DOMAIN_CARDS.map((dc) => ({
      ...dc,
      fallbackImage: dc.image,
    }));
  }, [liveCareers, flowConfig, failedImages]);

  // Keep cardsRef array sized to courses
  useEffect(() => {
    cardsRef.current = cardsRef.current.slice(0, coursesToDisplay.length);
  }, [coursesToDisplay]);

  // ---------------------------------------------------------------------------
  // 3D ORBIT TICK & DIRECT DOM TRANSFORMS (60 FPS, Zero React overhead)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (viewMode !== '3d') return;

    let animId: number;

    const tick = () => {
      // 1. Apply auto-rotation speed if not hovered or dragged
      if (!isHovered && !isDraggingRef.current) {
        rotationRef.current += 0.0032; // ~1 full rotation every 30 seconds
      }

      // 2. Apply inertial momentum deceleration
      if (!isDraggingRef.current && Math.abs(velocityRef.current) > 0.0001) {
        rotationRef.current += velocityRef.current;
        velocityRef.current *= 0.94; // friction
      }

      // 3. Keep rotation in [0, 2PI] range for stability
      if (rotationRef.current > Math.PI * 2) {
        rotationRef.current -= Math.PI * 2;
      } else if (rotationRef.current < 0) {
        rotationRef.current += Math.PI * 2;
      }

      // 4. Calculate responsive elliptical radii
      const isNarrowMobile = windowWidth < 400;
      const isMobile = windowWidth < 640;
      const isTablet = windowWidth >= 640 && windowWidth < 1024;
      const rx = isNarrowMobile ? 112 : isMobile ? 155 : isTablet ? 275 : 440;
      const rz = isNarrowMobile ? 75 : isMobile ? 95 : isTablet ? 145 : 210;

      const total = coursesToDisplay.length;
      let maxCos = -2;
      let closestIdx = 0;

      // 5. Update every card's 3D transform directly
      for (let i = 0; i < total; i++) {
        const el = cardsRef.current[i];
        if (!el) continue;

        const angle = rotationRef.current + (2 * Math.PI * i) / total;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);

        // Find which card is closest to the front center
        if (cosA > maxCos) {
          maxCos = cosA;
          closestIdx = i;
        }

        const x = sinA * rx;
        const z = cosA * rz;
        const f = (cosA + 1) / 2; // 0 (back) to 1 (front)

        const minScale = isMobile ? 0.65 : 0.72;
        const scale = minScale + (1.10 - minScale) * f;
        const rotateY = -sinA * 22; // curved cylinder angle
        const opacity = 0.38 + 0.62 * f;
        const zIndex = Math.round(f * 50);

        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${(-cosA * 8).toFixed(1)}px), ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.zIndex = `${zIndex}`;
        el.style.opacity = `${opacity.toFixed(2)}`;
        el.style.filter = `brightness(${(0.78 + 0.22 * f).toFixed(2)})`;
        el.style.pointerEvents = f > 0.4 ? 'auto' : 'none';
      }

      setActiveFrontIndex(closestIdx);
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [viewMode, isHovered, windowWidth, coursesToDisplay.length]);

  // ---------------------------------------------------------------------------
  // INTERACTIVE MOUSE & TOUCH DRAGGING
  // ---------------------------------------------------------------------------
  const handleDragStart = useCallback((clientX: number) => {
    isDraggingRef.current = true;
    dragStartXRef.current = clientX;
    dragStartRotationRef.current = rotationRef.current;
    lastDragXRef.current = clientX;
    lastDragTimeRef.current = performance.now();
    velocityRef.current = 0;
  }, []);

  const handleDragMove = useCallback((clientX: number) => {
    if (!isDraggingRef.current) return;
    const deltaX = clientX - dragStartXRef.current;
    const sensitivity = windowWidth < 640 ? 0.006 : 0.0035;
    rotationRef.current = dragStartRotationRef.current + deltaX * sensitivity;

    const now = performance.now();
    const dt = now - lastDragTimeRef.current;
    if (dt > 10) {
      const instantVelocity = ((clientX - lastDragXRef.current) / dt) * 0.02;
      velocityRef.current = instantVelocity;
      lastDragXRef.current = clientX;
      lastDragTimeRef.current = now;
    }
  }, [windowWidth]);

  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  // Step carousel by index (Next / Previous)
  const stepCarousel = (direction: 'left' | 'right') => {
    velocityRef.current = direction === 'left' ? -0.06 : 0.06;
  };

  const handleCardSelect = (slugOrId: string) => {
    if (onCardClick) {
      onCardClick(slugOrId);
    }
  };

  return (
    <section
      id="courses-section"
      ref={containerRef}
      aria-labelledby="learning-domains-title"
      className="relative w-full py-20 sm:py-28 bg-white text-[#172B4D] border-t border-b border-[#172B4D]/8 overflow-hidden font-['Plus_Jakarta_Sans',sans-serif] scroll-mt-20 select-none"
    >
      {/* Anchor targets for smooth scrolling and navbar links */}
      <div id="explore-domains-section" className="scroll-mt-20" />
      <div id="courses" className="scroll-mt-20" />

      {/* 1. CLEAN CORPORATE BACKGROUND ACCENTS (Soft Grey & Navy — No Background Image) */}
      <ParallaxLayer speed={-0.08} className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(#172B4D_1px,transparent_1px)] [background-size:28px_28px] opacity-[0.03] pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[780px] h-[420px] bg-[#F5F7FA] rounded-full blur-3xl opacity-90 pointer-events-none" />
      </ParallaxLayer>

      {/* 2. MINIMAL FLOATING DOMAIN CONSTELLATION NODES */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        {/* Left Cluster */}
        <div className="absolute top-[20%] left-[5%] sm:left-[7%] flex items-center justify-center w-10 h-10 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <BookOpen className="w-5 h-5 text-[#172B4D]/45" />
        </div>
        <div className="absolute top-[36%] left-[2%] sm:left-[4%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <GraduationCap className="w-4 h-4 text-[#172B4D]/40" />
        </div>
        <div className="absolute top-[50%] left-[4%] sm:left-[6%] flex items-center justify-center w-10 h-10 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Code className="w-5 h-5 text-[#172B4D]/45" />
        </div>
        <div className="absolute top-[66%] left-[3%] sm:left-[5%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Globe className="w-4 h-4 text-[#172B4D]/40" />
        </div>

        {/* Right Cluster */}
        <div className="absolute top-[22%] right-[19%] sm:right-[21%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Cpu className="w-4 h-4 text-[#172B4D]/40" />
        </div>
        <div className="absolute top-[32%] right-[5%] sm:right-[8%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Cloud className="w-4 h-4 text-[#172B4D]/40" />
        </div>
        <div className="absolute top-[54%] right-[4%] sm:right-[6%] flex items-center justify-center w-10 h-10 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Globe className="w-5 h-5 text-[#172B4D]/45" />
        </div>
        <div className="absolute top-[70%] right-[3%] sm:right-[5%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <Code className="w-4 h-4 text-[#172B4D]/40" />
        </div>
        <div className="absolute bottom-[16%] right-[13%] sm:right-[17%] flex items-center justify-center w-9 h-9 rounded-full bg-[#F5F7FA] border border-[#172B4D]/10 shadow-2xs">
          <GraduationCap className="w-4 h-4 text-[#172B4D]/40" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* 1. HEADER ROW */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-12">
          <ScrollReveal variant="fade-left" duration={750} className="max-w-2xl">
            {/* Interactive 3D Curriculum Orbit Eyebrow Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#F5F7FA] border border-[#172B4D]/12 shadow-2xs mb-3 sm:mb-4">
              <Sparkles className="w-4 h-4 text-[#8DB600] shrink-0" />
              <span className="text-xs sm:text-[13px] font-bold tracking-wider text-[#172B4D] uppercase font-['Plus_Jakarta_Sans',sans-serif]">
                Interactive 3D Curriculum Orbit
              </span>
            </div>

            <h2
              id="learning-domains-title"
              className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-black text-[#172B4D] tracking-tight leading-[1.08]"
            >
              Explore <span className="text-[#8DB600]">Learning</span> <span className="text-[#26467A]">Domains</span>
            </h2>
            <p className="mt-3 sm:mt-4 text-base sm:text-lg text-slate-600 font-normal leading-relaxed">
              Step into our 3D orbital curriculum. Drag horizontally or rotate to explore high-growth tech tracks curated by industry leads.
            </p>
          </ScrollReveal>

          {/* Action Toolbar: View Mode Toggle & Primary CTA */}
          <ScrollReveal variant="fade-right" delay={100} duration={750} className="flex flex-wrap items-center gap-3 shrink-0 self-start md:self-auto">
            {/* 3D vs Grid Toggle */}
            <div className="inline-flex items-center bg-[#F5F7FA] border border-[#172B4D]/12 rounded-xl p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                title="Switch to 3D Orbit View"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-[#172B4D] text-white shadow-sm'
                    : 'text-[#172B4D]/70 hover:text-[#172B4D]'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>3D Orbit</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Switch to Grid View"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#172B4D] text-white shadow-sm'
                    : 'text-[#172B4D]/70 hover:text-[#172B4D]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid View</span>
              </button>
            </div>
          </ScrollReveal>
        </div>

        {/* 2. 3D ORBIT VIEW CONTAINER */}
        {viewMode === '3d' && (
          <ScrollReveal variant="scale-up" delay={120} duration={850} threshold={0.08} className="relative w-full flex flex-col items-center">
            {/* 3D Interactive Stage */}
            <div
              ref={orbitContainerRef}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => {
                setIsHovered(false);
                handleDragEnd();
              }}
              onMouseDown={(e) => handleDragStart(e.clientX)}
              onMouseMove={(e) => handleDragMove(e.clientX)}
              onMouseUp={handleDragEnd}
              onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
              onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
              onTouchEnd={handleDragEnd}
              style={{ perspective: '1400px' }}
              className="relative w-full h-[340px] min-[375px]:h-[380px] sm:h-[440px] md:h-[480px] flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none"
            >
              {/* Subtle Studio Floor Shadow Sheen */}
              <div
                className="absolute inset-x-0 bottom-2 h-48 pointer-events-none opacity-65"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 42% at 50% 90%, rgba(23, 43, 77, 0.10), rgba(23, 43, 77, 0.03) 55%, transparent 80%)',
                }}
              />

              {/* ------------------------------------------------------------- */}
              {/* ORBITING 3D COURSE CARDS                                      */}
              {/* ------------------------------------------------------------- */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {coursesToDisplay.map((card, index) => {
                  const isFrontActive = index === activeFrontIndex;
                  return (
                    <div
                      key={card.id || card.slug}
                      ref={(el) => (cardsRef.current[index] = el)}
                      onClick={() => handleCardSelect(card.slug || card.id)}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        transformStyle: 'preserve-3d',
                        transition: isDraggingRef.current
                          ? 'none'
                          : 'box-shadow 0.3s ease, border-color 0.3s ease',
                        willChange: 'transform, opacity, z-index',
                      }}
                      className="group cursor-pointer pointer-events-auto"
                    >
                      {/* Individual 3D Card Body (Compact Fit, No Extra Blank Space) */}
                      <article
                        className={`w-[164px] min-[375px]:w-[184px] sm:w-[216px] md:w-[236px] rounded-2xl overflow-hidden bg-white border transition-all duration-300 flex flex-col ${
                          isFrontActive
                            ? 'border-2 border-[#8DB600] shadow-[0_24px_60px_rgba(23,43,77,0.18)] ring-2 ring-[#8DB600]/25'
                            : 'border-[#172B4D]/12 shadow-[0_16px_40px_rgba(23,43,77,0.10)] hover:border-[#172B4D]/30'
                        }`}
                      >
                        {/* Top Thumbnail Image (16:10 landscape fit) */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F5F7FA] shrink-0">
                          <img
                            src={card.image}
                            alt={card.title}
                            loading="eager"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [card.title]: true }))
                            }
                            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                          />

                          {/* Subtle Gradient Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#172B4D]/25 via-transparent to-black/15 pointer-events-none" />

                          {/* Top-Right Badge: Track Count */}
                          <div className="absolute top-3 right-3 flex items-center gap-1 z-10">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#172B4D]/15 text-[#172B4D] text-[10px] font-bold shadow-xs backdrop-blur-xs">
                              {card.level}
                            </span>
                          </div>

                          {/* Floating Domain Icon Chip */}
                          <div
                            style={{ backgroundColor: card.accentColor || '#8DB600' }}
                            className="absolute -bottom-3 left-3.5 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-md flex items-center justify-center text-white font-bold transition-transform duration-300 group-hover:scale-110"
                          >
                            {getDomainCategoryIcon(card.iconName || card.category, 'text-white')}
                          </div>
                        </div>

                        {/* Card Content & Details */}
                        <div className="p-3.5 sm:p-4 pt-4 sm:pt-5 bg-white">
                          {/* Track Subtitle */}
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                            {card.subtitle || 'CAREER TRACK'}
                          </div>

                          {/* Card Title */}
                          <h3 className="text-sm sm:text-base md:text-lg font-bold text-[#172B4D] tracking-tight leading-snug group-hover:text-[#8DB600] transition-colors line-clamp-1">
                            {card.title}
                          </h3>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Orbit Interaction Controls & Active Dots */}
            <div className="mt-4 flex flex-col items-center gap-3 z-20">
              {/* Stepper Arrows */}
              <div className="flex items-center gap-2 bg-[#F5F7FA] border border-[#172B4D]/12 px-3 py-1.5 rounded-2xl shadow-sm">
                <button
                  type="button"
                  onClick={() => stepCarousel('left')}
                  title="Rotate Previous Track"
                  className="w-7 h-7 rounded-xl bg-white hover:bg-[#172B4D] text-[#172B4D] hover:text-white border border-[#172B4D]/10 flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => stepCarousel('right')}
                  title="Rotate Next Track"
                  className="w-7 h-7 rounded-xl bg-white hover:bg-[#172B4D] text-[#172B4D] hover:text-white border border-[#172B4D]/10 flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Indicator Dots */}
              <div className="flex items-center gap-1.5">
                {coursesToDisplay.map((card, idx) => (
                  <button
                    key={card.id || card.slug}
                    onClick={() => {
                      const targetAngle = -(2 * Math.PI * idx) / coursesToDisplay.length;
                      rotationRef.current = targetAngle;
                    }}
                    title={`Focus on ${card.title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === activeFrontIndex
                        ? 'w-6 bg-[#172B4D]'
                        : 'w-1.5 bg-[#172B4D]/20 hover:bg-[#172B4D]/40'
                    }`}
                  />
                ))}
              </div>

              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <span>💡 Tip:</span>
                <span>Click and drag horizontally or hover over any card to inspect.</span>
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* 3. ALTERNATE GRID VIEW (Accessible & Side-by-Side Comparison) */}
        {viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
            {coursesToDisplay.map((card, idx) => (
              <ScrollReveal
                key={card.id || card.slug}
                variant="scale-up"
                staggerIndex={idx % 4}
                staggerStep={90}
                duration={700}
                className="flex"
              >
                <article
                  onClick={() => handleCardSelect(card.slug || card.id)}
                  className="w-full group relative flex flex-col bg-white rounded-2xl border border-[#172B4D]/10 hover:border-[#8DB600] shadow-[0_8px_28px_rgba(23,43,77,0.06)] hover:shadow-[0_16px_38px_rgba(23,43,77,0.12)] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 cursor-pointer"
                >
                {/* Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F5F7FA]">
                  <img
                    src={card.image}
                    alt={card.title}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [card.title]: true }))
                    }
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#172B4D]/20 via-transparent to-black/15" />

                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#172B4D]/15 text-[#172B4D] text-xs font-bold shadow-xs">
                    <span>{card.level}</span>
                  </div>

                  <div
                    style={{ backgroundColor: card.accentColor || '#8DB600' }}
                    className="absolute -bottom-3 left-4 z-10 w-9 h-9 rounded-xl shadow-md flex items-center justify-center text-white"
                  >
                    {getDomainCategoryIcon(card.iconName || card.category, 'text-white')}
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 pt-5 flex flex-col bg-white">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {card.subtitle || 'CAREER TRACK'}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#172B4D] mt-0.5 group-hover:text-[#8DB600] transition-colors line-clamp-1">
                    {card.title}
                  </h3>
                  {card.description && (
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {card.description}
                    </p>
                  )}
                </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>

      {/* Floating AI-Assistant Chat Bubble (Fixed Bottom-Right, when enabled) */}
      {showFloatingAiBubble && (
        <aside aria-label="AI Learning Copilot" className="fixed bottom-6 right-6 z-50">
          <button
            type="button"
            onClick={onAiChatClick}
            aria-label="Open InGage AI Assistant"
            className="group relative w-14 h-14 rounded-full bg-gradient-to-br from-[#143B7D] via-[#1E4E9E] to-[#8DB600] text-white shadow-2xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <span className="absolute -inset-1 rounded-full bg-lime-500/30 blur-xs group-hover:bg-lime-500/50 transition-colors" />
            <div className="relative flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </div>
            <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
          </button>
        </aside>
      )}
    </section>
  );
}

export default LearningDomains;
