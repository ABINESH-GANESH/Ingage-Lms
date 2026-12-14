import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Cpu,
  Eye,
  Flag,
  Globe,
  GraduationCap,
  Layers,
  Lightbulb,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';

interface AboutPageProps {
  onNavigate?: (path: string) => void;
}

const MISSION_PILLARS = [
  {
    num: '01',
    title: 'More Relevant',
    description:
      'Directly aligned with real workplace tech stacks and emerging industry requirements.',
    highlight: false,
  },
  {
    num: '02',
    title: 'More Practical',
    description:
      'Replacing passive lectures with active code compilation, hardware benches, and digital twins.',
    highlight: false,
  },
  {
    num: '03',
    title: 'More Connected',
    description:
      'Uniting universities, state skill missions, and enterprise leaders around the learner.',
    highlight: true,
  },
];

const VISION_PILLARS = [
  {
    step: '01',
    tag: 'ACADEMIC RIGOR',
    tagColor: 'text-[#143B7D]',
    iconBg: 'bg-[#EEF4FF] text-[#143B7D] border-[#143B7D]/20',
    title: 'Education',
    description:
      'Rigorous pedagogical framework, curriculum integration, and university alignments.',
    icon: GraduationCap,
  },
  {
    step: '02',
    tag: 'EMERGING TECH LAB',
    tagColor: 'text-sky-700',
    iconBg: 'bg-sky-50 text-sky-700 border-sky-200',
    title: 'Technology',
    description:
      'Hands-on AR/VR spatial setups, AI models, cloud sandboxes, and digital twins.',
    icon: Cpu,
  },
  {
    step: '03',
    tag: 'ENTERPRISE STANDARDS',
    tagColor: 'text-amber-700',
    iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Industry',
    description:
      'Production-grade workflows calibrated to real corporate and global hiring demands.',
    icon: Building2,
  },
  {
    step: '04',
    tag: 'PRACTICAL MASTERY',
    tagColor: 'text-purple-700',
    iconBg: 'bg-purple-50 text-purple-700 border-purple-200',
    title: 'Skills',
    description:
      'Functional code repositories, hardware troubleshooting, and applied competencies.',
    icon: Lightbulb,
  },
  {
    step: '05',
    tag: 'VERIFIED OUTCOMES',
    tagColor: 'text-[#5B7A00]',
    iconBg: 'bg-[#F4FBE8] text-[#5B7A00] border-[#8DB600]/30',
    title: 'Careers',
    description:
      'Industry certifications, executive portfolios, and direct hiring placement pipelines.',
    icon: Briefcase,
  },
];

const ECOSYSTEM_NODES = [
  {
    num: '01',
    title: 'STUDENTS',
    description: 'Ambitious learners seeking practical mastery & career transformation',
    highlight: false,
  },
  {
    num: '02',
    title: 'EDUCATORS',
    description: 'University faculty empowered with modern CoE tools & teaching aids',
    highlight: false,
  },
  {
    num: '03',
    title: 'INDUSTRY',
    description: 'Enterprise organizations requiring job-ready, specialized technical talent',
    highlight: false,
  },
  {
    num: '04',
    title: 'TECH PARTNERS',
    description: 'Global leaders (Google, Oracle, IBM, NVIDIA) providing verified curricula',
    highlight: false,
  },
  {
    num: '05',
    title: 'ORGANIZATIONS',
    description: 'Government & academic institutions scaling skill infrastructure',
    highlight: false,
  },
  {
    num: '06',
    title: 'CAREER SUCCESS',
    description: 'Graduates stepping into high-growth engineering & technology roles',
    highlight: true,
  },
];

const JOURNEY_MILESTONES = [
  {
    tag: 'FOUNDATION',
    title: 'Inception of InGage EduTech',
    description:
      'Established with a clear vision to bridge the university-industry skills divide through experiential technology education.',
    side: 'left' as const,
  },
  {
    tag: 'INNOVATION',
    title: 'Launch of Campus Centers of Excellence',
    description:
      'Deployed dedicated on-campus CoE labs equipped with AR/VR headsets, robotics benches, and AI compute clusters.',
    side: 'right' as const,
  },
  {
    tag: 'EXPANSION',
    title: 'State Skill Partnerships & TN Skill',
    description:
      'Partnered with premier state initiatives to deliver structured technical training to engineering students statewide.',
    side: 'left' as const,
  },
  {
    tag: 'ENTERPRISE',
    title: 'Global Technology Collaborations',
    description:
      'Integrated official certification programs from Google Cloud, Oracle, IBM, and NVIDIA into active learning tracks.',
    side: 'right' as const,
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172B4D]">
      {/* 1. HERO SECTION */}
      <section className="relative bg-white border-b border-slate-200 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.35] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#143B7D]/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
                ABOUT INGAGE EDUTECH
              </span>

              <div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#172B4D] tracking-tight leading-[1.1]">
                  ABOUT INGAGE
                </h1>
                <p className="mt-3 text-lg sm:text-xl font-bold text-[#143B7D] tracking-tight leading-snug uppercase">
                  BRIDGING THE GAP BETWEEN EDUCATION AND INDUSTRY.
                </p>
              </div>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                InGage EduTech is focused on transforming the way learners, educators and
                organizations connect with emerging technologies and industry-relevant skills.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('ecosystem')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#8DB600] hover:bg-[#7CA800] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <span>Explore Our Ecosystem</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('mission')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-slate-50 text-[#172B4D] border border-slate-300 text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <span>Our Mission &amp; Vision</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Visual Card */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-lg aspect-[16/10]">
                <img
                  src="/about-ingage-hero.jpg"
                  alt="InGage EduTech Leadership and Partnership Launch"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F2347]/90 border border-white/15 text-[11px] font-mono font-semibold tracking-wider text-white backdrop-blur-xs">
                    <span className="w-2 h-2 rounded-full bg-[#8DB600]" />
                    LEARN &bull; CONNECT &bull; INNOVATE &bull; GROW
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHO WE ARE */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#143B7D]/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
                WHO WE ARE
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight leading-tight uppercase">
                WE CONNECT LEARNING WITH REAL-WORLD OPPORTUNITY.
              </h2>
              <div className="w-12 h-1 rounded-full bg-[#8DB600]" />
            </div>

            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              <p className="font-semibold text-[#143B7D]">
                InGage EduTech bridges the critical gap between academic learning and industry
                expectations by building immersive, experiential learning environments, dedicated
                Centers of Excellence (CoE), and vendor-certified technical curricula.
              </p>
              <p>
                We empower students, engineering graduates, and professionals with hands-on exposure
                to Augmented &amp; Virtual Reality (AR/VR), Artificial Intelligence, Industrial IoT,
                robotics, and cloud engineering, transforming theoretical knowledge into
                production-ready capability.
              </p>
              <p>
                By partnering with premier academic institutions, state skill development initiatives
                (such as Tamil Nadu&apos;s TN Skill / TNSDC Mission), and global technology leaders
                (including Google Cloud, Oracle, IBM, and NVIDIA), InGage prepares India&apos;s next
                generation of engineers for high-impact careers.
              </p>
            </div>
          </div>

          {/* 4-column Highlights Strip */}
          <div className="bg-[#F5F7FA] border border-slate-200 rounded-2xl p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-[#143B7D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#172B4D]">CII Recognized</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  National Technology &amp; Industrial Excellence
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Cpu className="w-5 h-5 text-[#143B7D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#172B4D]">4+ Labs</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Specialized Hardware &amp; Simulation CoE Clusters
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Globe className="w-5 h-5 text-[#143B7D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#172B4D]">Pan-India</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Institutional &amp; Enterprise Collaboration Network
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#5B7A00] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-[#172B4D]">100% Hands-On</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Experiential Sandbox &amp; Production Codebases
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OUR MISSION */}
      <section id="mission" className="py-16 sm:py-20 bg-[#0B162C] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C5E86C]">
              <Target className="w-3.5 h-3.5" />
              OUR MISSION
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight uppercase">
              MAKING LEARNING MORE RELEVANT. MORE PRACTICAL. MORE CONNECTED.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              To democratize access to advanced technology education and empower every learner with
              experiential, industry-calibrated skills that translate directly into meaningful career
              impact and innovation leadership.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {MISSION_PILLARS.map((item) => (
              <div
                key={item.num}
                className={`rounded-2xl p-6 bg-[#11203D] border transition-colors ${
                  item.highlight
                    ? 'border-[#8DB600]'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-bold text-[#8DB600]">{item.num}</span>
                  <CheckCircle2 className="w-4 h-4 text-sky-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OUR VISION */}
      <section className="py-16 sm:py-20 bg-[#F5F7FA] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4FBE8] border border-[#8DB600]/30 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#5B7A00]">
              <Eye className="w-3.5 h-3.5" />
              OUR VISION
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight uppercase">
              BUILDING A FUTURE-READY{' '}
              <span className="text-[#8DB600]">LEARNING ECOSYSTEM</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We envision a borderless learning paradigm where academia and industry seamlessly
              converge. By anchoring technology, skills, industry, and careers directly around the
              learner, InGage empowers engineers to innovate boldly and shape tomorrow&apos;s
              technology landscape.
            </p>
          </div>

          {/* Central Anchor Card */}
          <div className="relative">
            <div className="max-w-[300px] mx-auto bg-white border border-[#143B7D]/60 rounded-2xl px-6 py-5 shadow-sm text-center relative z-10">
              <div className="w-12 h-12 rounded-full bg-[#F4FBE8] border border-[#8DB600] text-[#5B7A00] flex items-center justify-center mx-auto mb-3 relative">
                <UserCheck className="w-5 h-5" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#8DB600] border-2 border-white" />
              </div>
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#5B7A00]">
                Central Anchor
              </span>
              <h3 className="text-base sm:text-lg font-extrabold uppercase tracking-wide text-[#172B4D] mt-0.5">
                The Learner
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Core of all pedagogy, labs &amp; placement outcomes
              </p>
            </div>

            {/* Radiating Dashed Connectors (Desktop) */}
            <div className="hidden lg:block w-full h-14 relative -mt-px pointer-events-none" aria-hidden="true">
              <svg
                className="w-full h-full"
                viewBox="0 0 1000 56"
                preserveAspectRatio="none"
                fill="none"
              >
                <line x1="500" y1="0" x2="100" y2="56" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                <line x1="500" y1="0" x2="300" y2="56" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                <line x1="500" y1="0" x2="500" y2="56" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                <line x1="500" y1="0" x2="700" y2="56" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
                <line x1="500" y1="0" x2="900" y2="56" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />
              </svg>
            </div>
          </div>

          {/* 5 Connected Pillar Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 lg:gap-4 mt-6 lg:mt-0">
            {VISION_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              const isLast = idx === VISION_PILLARS.length - 1;
              return (
                <div
                  key={pillar.step}
                  className="relative bg-white border border-slate-200 rounded-2xl pt-7 pb-5 px-4 shadow-xs hover:shadow-md transition-shadow text-center flex flex-col justify-between"
                >
                  {/* Step Pill */}
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-600 shadow-2xs">
                    {pillar.step}
                    <span className={`w-1.5 h-1.5 rounded-full bg-current ${pillar.tagColor}`} />
                  </span>

                  <div>
                    <div
                      className={`w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4 ${pillar.iconBg}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`block text-[10px] font-bold uppercase tracking-[0.12em] mb-1.5 ${pillar.tagColor}`}
                    >
                      {pillar.tag}
                    </span>
                    <h3 className="text-base font-bold text-[#172B4D] mb-2">{pillar.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{pillar.description}</p>
                  </div>

                  <div
                    className={`mt-5 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] font-medium ${pillar.tagColor}`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Active InGage Pillar</span>
                  </div>

                  {/* Step Arrow Connector (Desktop) */}
                  {!isLast && (
                    <span
                      className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-400 shadow-2xs absolute -right-5 top-1/2 -translate-y-1/2 z-10"
                      aria-hidden="true"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. OUR ECOSYSTEM */}
      <section id="ecosystem" className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#143B7D]/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
              OUR ECOSYSTEM
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight uppercase">
              A CONNECTED NETWORK OF IMPACT
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              How InGage brings together critical stakeholders to build a sustainable, future-ready
              learning lifecycle.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {ECOSYSTEM_NODES.map((node) => (
              <div
                key={node.num}
                className={`rounded-2xl p-5 bg-white border shadow-xs flex flex-col justify-between ${
                  node.highlight ? 'border-2 border-[#143B7D]' : 'border-slate-200'
                }`}
              >
                <div>
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#EEF4FF] text-[#143B7D] text-[11px] font-mono font-bold mb-3">
                    {node.num}
                  </span>
                  <h3 className="text-xs font-extrabold text-[#172B4D] tracking-wide uppercase mb-2">
                    {node.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{node.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. GLOBAL COLLABORATIONS / OUR TECHNOLOGY ECOSYSTEM */}
      <section className="py-16 sm:py-20 bg-[#F5F7FA] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#143B7D]/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
              GLOBAL COLLABORATIONS
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight uppercase">
              OUR TECHNOLOGY ECOSYSTEM
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Integrated learning pathways calibrated with premier global technology leaders.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Google Cloud */}
            <div className="bg-white border border-slate-200 hover:border-[#143B7D]/35 rounded-2xl p-6 shadow-xs transition-colors flex flex-col justify-between space-y-4">
              <div>
                <div className="h-10 flex items-center gap-2.5">
                  <img
                    src="/logos/google-logo.jpg"
                    alt="Google Cloud"
                    className="h-9 w-9 rounded-lg object-contain"
                  />
                  <span className="text-base font-bold text-[#172B4D] tracking-tight">
                    Google Cloud
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 mt-3 px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#143B7D] text-[11px] font-semibold border border-[#143B7D]/15">
                  <CheckCircle2 className="w-3 h-3" />
                  Authorized Learning Partner
                </span>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  Associate Cloud Engineer, Data Analytics, AI &amp; Cybersecurity tracks
                </p>
              </div>
            </div>

            {/* Oracle */}
            <div className="bg-white border border-slate-200 hover:border-[#143B7D]/35 rounded-2xl p-6 shadow-xs transition-colors flex flex-col justify-between space-y-4">
              <div>
                <div className="h-10 flex items-center">
                  <img
                    src="/logos/oracle.svg"
                    alt="Oracle"
                    className="h-5 w-auto object-contain"
                  />
                </div>
                <span className="inline-flex items-center gap-1 mt-3 px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#143B7D] text-[11px] font-semibold border border-[#143B7D]/15">
                  <CheckCircle2 className="w-3 h-3" />
                  Official Partner
                </span>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  Oracle Cloud Infrastructure (OCI), Autonomous Database &amp; AI Workflows
                </p>
              </div>
            </div>

            {/* IBM */}
            <div className="bg-white border border-slate-200 hover:border-[#143B7D]/35 rounded-2xl p-6 shadow-xs transition-colors flex flex-col justify-between space-y-4">
              <div>
                <div className="h-10 flex items-center">
                  <img
                    src="/logos/ibm-logo.png"
                    alt="IBM"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <span className="inline-flex items-center gap-1 mt-3 px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#143B7D] text-[11px] font-semibold border border-[#143B7D]/15">
                  <CheckCircle2 className="w-3 h-3" />
                  Official Partner
                </span>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  Cloud Fundamentals, Cybersecurity Defense &amp; Applied AI Credentials
                </p>
              </div>
            </div>

            {/* NVIDIA */}
            <div className="bg-white border border-slate-200 hover:border-[#143B7D]/35 rounded-2xl p-6 shadow-xs transition-colors flex flex-col justify-between space-y-4">
              <div>
                <div className="h-10 flex items-center">
                  <img
                    src="/logos/nvidia.svg"
                    alt="NVIDIA"
                    className="h-6 w-auto object-contain"
                  />
                </div>
                <span className="inline-flex items-center gap-1 mt-3 px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#143B7D] text-[11px] font-semibold border border-[#143B7D]/15">
                  <CheckCircle2 className="w-3 h-3" />
                  AI &amp; GPU Partner
                </span>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                  Deep Learning Institute, GPU Computing &amp; Industrial Omniverse
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. EVOLUTION / OUR JOURNEY */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF4FF] border border-[#143B7D]/15 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#143B7D]">
              EVOLUTION
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#172B4D] tracking-tight uppercase">
              OUR JOURNEY
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Key milestones in our ongoing mission to democratize advanced technology education.
            </p>
          </div>

          <div className="relative">
            {/* Vertical Timeline Line */}
            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-slate-200 -translate-x-1/2" />

            <div className="space-y-8">
              {JOURNEY_MILESTONES.map((m) => (
                <div
                  key={m.tag}
                  className="relative grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
                >
                  {/* Center Flag Node */}
                  <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-white border border-slate-300 shadow-2xs items-center justify-center text-[#143B7D] z-10">
                    <Flag className="w-4 h-4" />
                  </div>

                  {m.side === 'left' ? (
                    <>
                      <div className="md:pr-10">
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#5B7A00]">
                            {m.tag}
                          </span>
                          <h3 className="text-base font-bold text-[#172B4D] mt-1">{m.title}</h3>
                          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                            {m.description}
                          </p>
                        </div>
                      </div>
                      <div className="hidden md:block" />
                    </>
                  ) : (
                    <>
                      <div className="hidden md:block" />
                      <div className="md:pl-10">
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#5B7A00]">
                            {m.tag}
                          </span>
                          <h3 className="text-base font-bold text-[#172B4D] mt-1">{m.title}</h3>
                          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                            {m.description}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {onNavigate && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => onNavigate('/courses')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#143B7D] hover:bg-[#0D2854] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Explore Courses &amp; Domains</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
