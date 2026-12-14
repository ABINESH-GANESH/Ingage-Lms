import React, { useMemo } from 'react';
import {
  BarChart3,
  ClipboardList,
  Lightbulb,
  UserCog,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export interface KeyResponsibilitiesProps {
  careerTitle: string;
  careerSlug?: string;
  apiResponsibilities?: Array<{ id?: number | string; responsibility: string; icon?: string }>;
  apiSkills?: Array<{ name?: string; skillName?: string } | string>;
  modulesCount?: number;
  labsCount?: number;
  projectsCount?: number;
  certificateIncluded?: boolean;
  moduleLabels?: string[];
  onStartLearningPath?: () => void;
}

interface JobElementCard {
  id: 'tasks' | 'skills' | 'tools' | 'responsibilities' | 'performance' | 'environment';
  title: string;
  description: string;
  icon: LucideIcon;
  cardClasses: string;
  iconClasses: string;
}

function CenterLearnerAvatar() {
  return (
    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-bg-surface border-2 border-navy-banner shadow-md flex items-center justify-center z-10 shrink-0">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="w-24 h-24 sm:w-28 sm:h-28 rounded-full"
        fill="none"
      >
        <circle cx="50" cy="50" r="46" fill="#F4F6FB" />
        {/* Hair back */}
        <path
          d="M28 54c0-17 9.5-29 22-29s22 12 22 29v12H28V54z"
          fill="#0F2347"
        />
        {/* Shoulders / Top */}
        <path
          d="M22 92c3-14 14-21 28-21s25 7 28 21H22z"
          fill="#7C3AED"
        />
        {/* Neck */}
        <rect x="44" y="61" width="12" height="12" rx="5" fill="#F6B89E" />
        {/* Face */}
        <circle cx="50" cy="48" r="16" fill="#FCD3BE" />
        {/* Hair bangs */}
        <path
          d="M34 45c2-10 10-16 18-16 9 0 15 6 16 15-4-4-10-6-16-6-7 0-13 3-18 7z"
          fill="#0F2347"
        />
        {/* Eyes & Smile */}
        <circle cx="44" cy="49" r="1.8" fill="#172B4D" />
        <circle cx="56" cy="49" r="1.8" fill="#172B4D" />
        <circle cx="40.5" cy="52.5" r="2.2" fill="#F48FB1" opacity="0.55" />
        <circle cx="59.5" cy="52.5" r="2.2" fill="#F48FB1" opacity="0.55" />
        <path
          d="M46 55.5c2.2 2.2 5.8 2.2 8 0"
          stroke="#C26A5A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Sparkle lines */}
        <line x1="72" y1="24" x2="77" y2="19" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
        <line x1="77" y1="30" x2="83" y2="29" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
        <line x1="75" y1="36" x2="80" y2="39" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function ElementCard({
  item,
  index,
  reducedMotion,
}: {
  item: JobElementCard;
  index: number;
  reducedMotion: boolean | null;
}) {
  const Icon = item.icon;
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.35, delay: index * 0.06, ease: 'easeOut' }
      }
      className={`relative z-10 rounded-2xl border p-4 shadow-xs flex items-start gap-3.5 ${item.cardClasses}`}
    >
      <div
        aria-hidden="true"
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${item.iconClasses}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <h3 className="font-heading text-sm sm:text-base font-bold text-navy-banner leading-snug">
          {item.title}
        </h3>
        <p className="text-xs text-text-secondary leading-relaxed mt-1">
          {item.description}
        </p>
      </div>
    </motion.div>
  );
}

export const KeyResponsibilities: React.FC<KeyResponsibilitiesProps> = ({
  careerTitle,
  apiResponsibilities,
  apiSkills,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const elements = useMemo<Record<JobElementCard['id'], JobElementCard>>(() => {
    const skillNames = (apiSkills || [])
      .map((s) => (typeof s === 'string' ? s : s?.skillName || s?.name || ''))
      .filter(Boolean);

    const firstResp = apiResponsibilities?.[0]?.responsibility?.trim();
    const secondResp = apiResponsibilities?.[1]?.responsibility?.trim();

    return {
      tasks: {
        id: 'tasks',
        title: 'Tasks',
        description:
          firstResp && firstResp.length <= 90
            ? firstResp
            : 'Day-to-day activities and key sprint deliverables.',
        icon: ClipboardList,
        cardClasses: 'bg-violet-50/90 border-violet-200/80',
        iconClasses: 'bg-violet-200/75 text-navy-banner',
      },
      skills: {
        id: 'skills',
        title: 'Skills',
        description:
          skillNames.length >= 2
            ? `Capabilities in ${skillNames.slice(0, 3).join(', ')} needed to succeed.`
            : 'Capabilities and technical knowledge needed to succeed.',
        icon: Lightbulb,
        cardClasses: 'bg-bg-surface border-border-subtle',
        iconClasses: 'bg-rose-100 text-rose-700',
      },
      tools: {
        id: 'tools',
        title: 'Tools',
        description: 'Systems, cloud software, and frameworks used in the role.',
        icon: Wrench,
        cardClasses: 'bg-secondary-soft/90 border-lime-border',
        iconClasses: 'bg-lime-200/75 text-secondary-dark',
      },
      responsibilities: {
        id: 'responsibilities',
        title: 'Responsibilities',
        description:
          secondResp && secondResp.length <= 90
            ? secondResp
            : 'Ownership, architectural decisions, and accountability.',
        icon: UserCog,
        cardClasses: 'bg-bg-surface border-border-subtle',
        iconClasses: 'bg-emerald-100 text-emerald-700',
      },
      performance: {
        id: 'performance',
        title: 'Performance',
        description: 'Goals, production KPIs, and expected project outcomes.',
        icon: BarChart3,
        cardClasses: 'bg-bg-surface border-border-subtle',
        iconClasses: 'bg-purple-100 text-purple-700',
      },
      environment: {
        id: 'environment',
        title: 'Work environment',
        description: 'Team context, engineering setting, and collaboration style.',
        icon: Users,
        cardClasses: 'bg-sky-50/90 border-sky-200/80',
        iconClasses: 'bg-sky-200/75 text-primary',
      },
    };
  }, [apiResponsibilities, apiSkills]);

  return (
    <section
      aria-labelledby="key-responsibilities-heading"
      className="bg-bg-subtle/70 border border-border-subtle rounded-3xl p-5 sm:p-8"
    >
      {/* Header */}
      <div className="mb-8">
        <h2
          id="key-responsibilities-heading"
          className="font-heading text-2xl sm:text-3xl font-extrabold text-navy-banner tracking-tight leading-tight"
        >
          Key Responsibilities &amp; Outcomes
        </h2>
        <div
          aria-hidden="true"
          className="w-16 h-1 rounded-full bg-gradient-to-r from-secondary via-purple-400 to-cyan mt-3 mb-3"
        />
        <p className="text-sm sm:text-base text-text-secondary">
          The 6 core elements you will practice and deliver as a working {careerTitle}.
        </p>
      </div>

      {/* Mobile / Tablet Layout */}
      <div className="md:hidden space-y-4">
        <div className="flex justify-center pb-2">
          <CenterLearnerAvatar />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {(['tasks', 'skills', 'tools', 'responsibilities', 'performance', 'environment'] as const).map(
            (key, idx) => (
              <ElementCard
                key={key}
                item={elements[key]}
                index={idx}
                reducedMotion={shouldReduceMotion}
              />
            )
          )}
        </div>
      </div>

      {/* Desktop Hub-and-Spoke Diagram */}
      <div className="hidden md:block relative">
        {/* SVG Connector Lines + Terminal Dots */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 460"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="none"
        >
          {/* Top vertical line: Center -> Tasks */}
          <line x1="400" y1="175" x2="400" y2="112" stroke="#0B1D3A" strokeWidth="1.75" />
          <circle cx="400" cy="112" r="4" fill="#0B1D3A" />

          {/* Bottom vertical line: Center -> Work environment */}
          <line x1="400" y1="285" x2="400" y2="348" stroke="#0B1D3A" strokeWidth="1.75" />
          <circle cx="400" cy="348" r="4" fill="#0B1D3A" />

          {/* Top-left bent line: Center -> Skills */}
          <polyline
            points="350,200 315,155 268,155"
            stroke="#0B1D3A"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="268" cy="155" r="4" fill="#0B1D3A" />

          {/* Bottom-left bent line: Center -> Tools */}
          <polyline
            points="350,260 315,305 268,305"
            stroke="#0B1D3A"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="268" cy="305" r="4" fill="#0B1D3A" />

          {/* Top-right bent line: Center -> Responsibilities */}
          <polyline
            points="450,200 485,155 532,155"
            stroke="#0B1D3A"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="532" cy="155" r="4" fill="#0B1D3A" />

          {/* Bottom-right bent line: Center -> Performance */}
          <polyline
            points="450,260 485,305 532,305"
            stroke="#0B1D3A"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="532" cy="305" r="4" fill="#0B1D3A" />
        </svg>

        <div className="grid grid-cols-3 gap-6 items-center min-h-[460px]">
          {/* Left Column: Skills & Tools */}
          <div className="flex flex-col justify-center gap-12">
            <ElementCard
              item={elements.skills}
              index={1}
              reducedMotion={shouldReduceMotion}
            />
            <ElementCard
              item={elements.tools}
              index={2}
              reducedMotion={shouldReduceMotion}
            />
          </div>

          {/* Center Column: Tasks, Learner Hub, Work Environment */}
          <div className="flex flex-col items-center justify-between gap-8 h-full py-1">
            <div className="w-full">
              <ElementCard
                item={elements.tasks}
                index={0}
                reducedMotion={shouldReduceMotion}
              />
            </div>
            <CenterLearnerAvatar />
            <div className="w-full">
              <ElementCard
                item={elements.environment}
                index={5}
                reducedMotion={shouldReduceMotion}
              />
            </div>
          </div>

          {/* Right Column: Responsibilities & Performance */}
          <div className="flex flex-col justify-center gap-12">
            <ElementCard
              item={elements.responsibilities}
              index={3}
              reducedMotion={shouldReduceMotion}
            />
            <ElementCard
              item={elements.performance}
              index={4}
              reducedMotion={shouldReduceMotion}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default KeyResponsibilities;
