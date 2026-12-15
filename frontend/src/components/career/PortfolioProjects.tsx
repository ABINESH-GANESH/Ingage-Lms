import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Box,
  Cpu,
  Layers,
  Shield,
  Terminal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export type Project = {
  id: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  labType: string;
  title: string;
  description: string;
  tech: string[];
  imageUrl: string;
  href?: string;
};

export interface PortfolioProjectsProps {
  apiProjects?: Array<{
    id?: number | string;
    title?: string;
    description?: string;
    difficulty?: string;
    technologies?: string;
    imageUrl?: string;
    category?: string;
    labType?: string;
    projectUrl?: string;
    url?: string;
    demoUrl?: string;
    githubUrl?: string;
    link?: string;
  }>;
  onSelectProject: (href: string) => void;
}

const DEFAULT_BANNER_IMAGES = [
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=900&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=900&auto=format&fit=crop&q=80',
];

const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'sample-infra-setup',
    level: 'Intermediate',
    labType: 'ARCHITECTURE LAB',
    title: 'Enterprise Cloud Infrastructure Setup',
    description:
      'Design and provision a multi-region Google Cloud VPC architecture with secure bastion hosts, managed NAT gateways, and private database subnets.',
    tech: ['Google Cloud VPC', 'Compute Engine', 'Cloud NAT', 'IAM'],
    imageUrl: DEFAULT_BANNER_IMAGES[0],
  },
  {
    id: 'sample-scalable-deploy',
    level: 'Advanced',
    labType: 'PRODUCTION DEPLOYMENT',
    title: 'Scalable Web Application Deployment',
    description:
      'Deploy an autoscaling web application on Google Kubernetes Engine with Cloud Load Balancing, SSL termination, and Cloud CDN caching.',
    tech: ['GKE', 'Cloud Load Balancing', 'Cloud Armor', 'Docker'],
    imageUrl: DEFAULT_BANNER_IMAGES[1],
  },
];

function normalizeLevel(raw?: string, idx = 0): Project['level'] {
  const val = (raw || '').toLowerCase();
  if (val.includes('begin') || val.includes('easy') || val.includes('basic')) {
    return 'Beginner';
  }
  if (val.includes('inter') || val.includes('med')) {
    return 'Intermediate';
  }
  if (val.includes('adv') || val.includes('hard') || val.includes('cap')) {
    return 'Advanced';
  }
  return idx % 2 === 0 ? 'Intermediate' : 'Advanced';
}

function parseTechList(raw?: unknown, fallback: string[] = ['React', 'Node', 'Docker']): string[] {
  if (Array.isArray(raw)) {
    const arr = raw.map((item) => String(item || '').trim()).filter(Boolean);
    return arr.length > 0 ? arr : fallback;
  }
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const parsed = raw
    .split(/[,|•/]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : fallback;
}

function getLevelBadgeClasses(level: Project['level']): string {
  switch (level) {
    case 'Beginner':
      return 'bg-secondary-soft/95 text-secondary-dark border border-lime-border';
    case 'Intermediate':
      return 'bg-amber-50/95 text-amber-800 border border-amber-200/80';
    case 'Advanced':
      return 'bg-rose-50/95 text-rose-700 border border-rose-200/80';
  }
}

function renderTechLogo(techName?: string): React.ReactNode {
  const lower = String(techName || '').trim().toLowerCase();

  if (lower.includes('react')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="2.1" fill="#00D8FF" />
        <g stroke="#00D8FF" strokeWidth="1.3" fill="none">
          <ellipse cx="12" cy="12" rx="10" ry="4.2" />
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)" />
        </g>
      </svg>
    );
  }

  if (lower.includes('node')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#5FA04E"
          d="M12 1.8l9 5.2v10l-9 5.2-9-5.2V7l9-5.2z"
        />
        <text
          x="12"
          y="15"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="800"
          fill="#FFFFFF"
          fontFamily="Inter, sans-serif"
        >
          JS
        </text>
      </svg>
    );
  }

  if (lower.includes('google cloud') || lower === 'gcp' || lower.includes('cloud')) {
    return (
      <img
        src="/logos/google-cloud.svg"
        alt=""
        aria-hidden="true"
        className="w-3.5 h-3.5 object-contain shrink-0"
        loading="lazy"
      />
    );
  }

  if (lower.includes('docker')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#2496ED"
          d="M13 7h2.5v2.5H13V7zm-3.5 0H12v2.5H9.5V7zm-3.5 0h2.5v2.5H6V7zm3.5-3.5H12V6H9.5V3.5zm3.5 0h2.5V6H13V3.5zm7.8 5.2c-.5-.4-1.7-.5-2.6-.3-.1-.9-.7-1.7-1.4-2.3l-.5-.4-.4.5c-.5.6-.7 1.6-.6 2.4.1.6.3 1.2.7 1.6-.4.2-.9.4-1.5.5H2.5l-.1.6c-.2 1.8.3 3.7 1.4 5 1.1 1.4 2.8 2.2 4.8 2.2 4.6 0 8.1-2.1 9.8-6 .7 0 2.1 0 2.9-1.4.1-.1.3-.6.4-.8l-.9-.6z"
        />
      </svg>
    );
  }

  if (lower.includes('kube') || lower === 'gke' || lower.includes('helm')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#326CE5"
          d="M12 1.5l8.2 3.9 2 8.9-5.7 7.2H7.5L1.8 14.3l2-8.9L12 1.5z"
        />
        <circle cx="12" cy="12" r="3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
      </svg>
    );
  }

  if (lower.includes('aws')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#232F3E" d="M6.8 13.8l2.1-6.6h1.7l2.1 6.6h-1.4l-.4-1.5H8.6l-.4 1.5H6.8zm2.2-2.7h1.5L9.8 8.7 9 11.1z" />
        <path fill="#FF9900" d="M3.5 16.3c4.8 3.2 12.2 3.2 17 0 .3-.2.6.2.3.5-4.7 3.8-12.9 3.8-17.6 0-.3-.3 0-.7.3-.5z" />
      </svg>
    );
  }

  if (lower.includes('python')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#3776AB" d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h4v.6H6.5S3 5.9 3 10s3 4 3 4h1.8v-2s-.1-3 3-3h5.1s2.8 0 2.8-2.7V4.7S19.1 2 11.9 2zm-2 1.6a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4z" />
        <path fill="#FFD43B" d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9h-4v-.6h5.6s3.5.4 3.5-3.7-3-4-3-4h-1.8v2s.1 3-3 3H8.1s-2.8 0-2.8 2.7v1.6S4.9 22 12.1 22zm2-1.6a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4z" />
      </svg>
    );
  }

  if (lower.includes('typescript') || lower === 'ts') {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6" />
        <text x="13" y="18" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF" fontFamily="Inter, sans-serif">
          TS
        </text>
      </svg>
    );
  }

  if (lower.includes('git')) {
    return (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#F05032"
          d="M21.6 11.2l-8.8-8.8a1.2 1.2 0 0 0-1.7 0L9.3 4.2l2.3 2.3a1.4 1.4 0 0 1 1.8 1.8l2.2 2.2a1.4 1.4 0 1 1-.8.8l-2-2v5.4a1.4 1.4 0 1 1-1.2 0V9.1a1.4 1.4 0 0 1-.8-1.8L8.5 5l-6.1 6.1a1.2 1.2 0 0 0 0 1.7l8.8 8.8a1.2 1.2 0 0 0 1.7 0l8.7-8.7a1.2 1.2 0 0 0 0-1.7z"
        />
      </svg>
    );
  }

  if (lower.includes('iam') || lower.includes('armor') || lower.includes('sec')) {
    return <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />;
  }
  if (lower.includes('engine') || lower.includes('container')) {
    return <Box className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />;
  }
  return <Terminal className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />;
}

export const PortfolioProjects: React.FC<PortfolioProjectsProps> = ({
  apiProjects,
  onSelectProject,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const handleOpenProject = (url?: string) => {
    if (!url) return;
    const trimmed = url.trim();
    if (!trimmed) return;
    if (/^https?:\/\//i.test(trimmed)) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      return;
    }
    onSelectProject(trimmed);
  };

  const projects = useMemo<Project[]>(() => {
    if (!apiProjects || apiProjects.length === 0) {
      return SAMPLE_PROJECTS;
    }

    return apiProjects.map((proj, idx) => {
      const level = normalizeLevel(proj.difficulty, idx);
      const sampleFallback = SAMPLE_PROJECTS[idx % SAMPLE_PROJECTS.length];
      const adminUrl =
        proj.projectUrl?.trim() ||
        proj.url?.trim() ||
        proj.demoUrl?.trim() ||
        proj.githubUrl?.trim() ||
        proj.link?.trim() ||
        undefined;

      return {
        id: String(proj.id ?? `project-${idx}`),
        level,
        labType:
          (proj.labType || proj.category || '').trim().toUpperCase() ||
          (level === 'Advanced' ? 'PRODUCTION DEPLOYMENT' : 'ARCHITECTURE LAB'),
        title: proj.title?.trim() || sampleFallback.title,
        description: proj.description?.trim() || sampleFallback.description,
        tech: parseTechList(proj.technologies, sampleFallback.tech),
        imageUrl: proj.imageUrl?.trim() || DEFAULT_BANNER_IMAGES[idx % DEFAULT_BANNER_IMAGES.length],
        href: adminUrl,
      };
    });
  }, [apiProjects]);

  return (
    <section aria-labelledby="portfolio-projects-heading" className="space-y-6">
      {/* Header */}
      <div>
        <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-secondary-dark">
          Portfolio Artifacts
        </span>
        <h2
          id="portfolio-projects-heading"
          className="font-heading text-2xl sm:text-3xl font-bold text-text-primary tracking-tight mt-1"
        >
          Portfolio Projects
        </h2>
        <p className="text-sm text-text-secondary mt-1.5 max-w-2xl leading-relaxed">
          Build and demonstrate practical projects that showcase your skills to recruiters and engineering teams.
        </p>
      </div>

      {/* 2-Column Project Cards */}
      <div className={`grid grid-cols-1 ${projects.length > 1 ? 'md:grid-cols-2' : ''} gap-5`}>
        {projects.map((project, idx) => (
          <motion.article
            key={project.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.35, delay: idx * 0.08, ease: 'easeOut' }
            }
            className="group bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-border-strong hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 transition-all duration-200 flex flex-col"
          >
            {/* Dark Banner Image with Top Badges */}
            <div className="relative h-44 sm:h-48 bg-navy-banner overflow-hidden">
              <img
                src={project.imageUrl}
                alt={project.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-navy-banner/60 via-navy-banner/20 to-navy-banner/50"
              />

              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0 text-primary"
                  >
                    <Layers className="w-4 h-4" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur-xs text-text-primary text-[11px] font-bold uppercase tracking-wider shadow-xs">
                    {project.labType}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider shadow-xs ${getLevelBadgeClasses(
                      project.level
                    )}`}
                  >
                    {project.level}
                  </span>
                </div>

                {project.href && (
                  <button
                    type="button"
                    onClick={() => handleOpenProject(project.href)}
                    aria-label={`Open ${project.title}`}
                    title="Open project"
                    className="w-8 h-8 rounded-lg bg-white/95 hover:bg-white text-text-primary shadow-sm flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                  >
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Card Content */}
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-heading text-lg font-bold text-text-primary leading-snug mb-2">
                  {project.title}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed mb-5">
                  {project.description}
                </p>
              </div>

              <div className="pt-4 border-t border-border-subtle">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-text-muted mb-2.5">
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tech Stack:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {project.tech.map((item) => (
                    <span
                      key={`${project.id}-${item}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-bg-subtle border border-border-subtle text-xs font-medium text-text-primary"
                    >
                      {renderTechLogo(item)}
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
};

export default PortfolioProjects;
