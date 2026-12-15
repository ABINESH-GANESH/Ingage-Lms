import React, { useMemo } from 'react';
import { Cpu, Layers, Server, ShieldCheck, Terminal } from 'lucide-react';
import { ScrollReveal } from '../ScrollReveal';

export interface SkillsMarqueeProps {
  skills: string[];
  careerTitle?: string;
  careerCategory?: string;
}

function renderSkillLogo(skillName?: string): React.ReactNode {
  const lower = String(skillName || '').trim().toLowerCase();

  if (lower.includes('react')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#5FA04E" d="M12 1.8l9 5.2v10l-9 5.2-9-5.2V7l9-5.2z" />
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
        className="w-4 h-4 object-contain shrink-0"
        loading="lazy"
      />
    );
  }

  if (lower.includes('docker') || lower.includes('container')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#2496ED"
          d="M13 7h2.5v2.5H13V7zm-3.5 0H12v2.5H9.5V7zm-3.5 0h2.5v2.5H6V7zm3.5-3.5H12V6H9.5V3.5zm3.5 0h2.5V6H13V3.5zm7.8 5.2c-.5-.4-1.7-.5-2.6-.3-.1-.9-.7-1.7-1.4-2.3l-.5-.4-.4.5c-.5.6-.7 1.6-.6 2.4.1.6.3 1.2.7 1.6-.4.2-.9.4-1.5.5H2.5l-.1.6c-.2 1.8.3 3.7 1.4 5 1.1 1.4 2.8 2.2 4.8 2.2 4.6 0 8.1-2.1 9.8-6 .7 0 2.1 0 2.9-1.4.1-.1.3-.6.4-.8l-.9-.6z"
        />
      </svg>
    );
  }

  if (lower.includes('kube') || lower === 'gke' || lower.includes('k8s') || lower.includes('helm')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#326CE5" d="M12 1.5l8.2 3.9 2 8.9-5.7 7.2H7.5L1.8 14.3l2-8.9L12 1.5z" />
        <circle cx="12" cy="12" r="3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
      </svg>
    );
  }

  if (lower.includes('aws')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#232F3E" d="M6.8 13.8l2.1-6.6h1.7l2.1 6.6h-1.4l-.4-1.5H8.6l-.4 1.5H6.8zm2.2-2.7h1.5L9.8 8.7 9 11.1z" />
        <path fill="#FF9900" d="M3.5 16.3c4.8 3.2 12.2 3.2 17 0 .3-.2.6.2.3.5-4.7 3.8-12.9 3.8-17.6 0-.3-.3 0-.7.3-.5z" />
      </svg>
    );
  }

  if (lower.includes('python')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#3776AB" d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h4v.6H6.5S3 5.9 3 10s3 4 3 4h1.8v-2s-.1-3 3-3h5.1s2.8 0 2.8-2.7V4.7S19.1 2 11.9 2zm-2 1.6a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4z" />
        <path fill="#FFD43B" d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9h-4v-.6h5.6s3.5.4 3.5-3.7-3-4-3-4h-1.8v2s.1 3-3 3H8.1s-2.8 0-2.8 2.7v1.6S4.9 22 12.1 22zm2-1.6a.7.7 0 1 1 0-1.4.7.7 0 0 1 0 1.4z" />
      </svg>
    );
  }

  if (lower.includes('typescript') || lower === 'ts') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6" />
        <text x="13" y="18" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF" fontFamily="Inter, sans-serif">
          TS
        </text>
      </svg>
    );
  }

  if (lower.includes('git') || lower.includes('version control')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#F05032"
          d="M21.6 11.2l-8.8-8.8a1.2 1.2 0 0 0-1.7 0L9.3 4.2l2.3 2.3a1.4 1.4 0 0 1 1.8 1.8l2.2 2.2a1.4 1.4 0 1 1-.8.8l-2-2v5.4a1.4 1.4 0 1 1-1.2 0V9.1a1.4 1.4 0 0 1-.8-1.8L8.5 5l-6.1 6.1a1.2 1.2 0 0 0 0 1.7l8.8 8.8a1.2 1.2 0 0 0 1.7 0l8.7-8.7a1.2 1.2 0 0 0 0-1.7z"
        />
      </svg>
    );
  }

  if (lower.includes('terraform')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#7B42BC" d="M1.5 4.2l6 3.5v7l-6-3.5v-7zm7.5 4.3l6 3.5v7l-6-3.5v-7zm0-4.3l6 3.5v3.2l-6-3.5V4.2zm7.5 4.3l6-3.5v7l-6 3.5v-7z" />
      </svg>
    );
  }

  if (lower.includes('jenkins') || lower.includes('ci/cd')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#D33833" />
        <path d="M8.5 14.5l2.5 2.5 5-5.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    );
  }

  if (lower.includes('linux')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#172B4D" />
        <ellipse cx="12" cy="14" rx="4.5" ry="5.5" fill="#FFFFFF" />
        <circle cx="10.5" cy="8.5" r="1" fill="#FFFFFF" />
        <circle cx="13.5" cy="8.5" r="1" fill="#FFFFFF" />
        <polygon points="12,10 10.5,11.5 13.5,11.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (lower.includes('nvidia') || lower.includes('gpu') || lower.includes('ai')) {
    return (
      <img
        src="/logos/nvidia.svg"
        alt=""
        aria-hidden="true"
        className="w-4 h-4 object-contain shrink-0"
        loading="lazy"
      />
    );
  }

  if (lower.includes('oracle') || lower.includes('sql') || lower.includes('database')) {
    return (
      <img
        src="/logos/oracle.svg"
        alt=""
        aria-hidden="true"
        className="w-4 h-4 object-contain shrink-0"
        loading="lazy"
      />
    );
  }

  if (lower.includes('ibm')) {
    return (
      <img
        src="/logos/ibm-logo.png"
        alt=""
        aria-hidden="true"
        className="w-4 h-4 object-contain shrink-0"
        loading="lazy"
      />
    );
  }

  if (lower.includes('architecture') || lower.includes('design')) {
    return <Layers className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />;
  }

  if (lower.includes('api') || lower.includes('backend') || lower.includes('server')) {
    return <Server className="w-4 h-4 text-cyan shrink-0" aria-hidden="true" />;
  }

  if (lower.includes('security') || lower.includes('devsecops')) {
    return <ShieldCheck className="w-4 h-4 text-secondary-dark shrink-0" aria-hidden="true" />;
  }

  if (lower.includes('data') || lower.includes('problem')) {
    return <Cpu className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />;
  }

  return <Terminal className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />;
}

export const SkillsMarquee: React.FC<SkillsMarqueeProps> = ({ skills }) => {
  // Duplicate enough times so the -50% marquee track is wide and seamless even with 3-4 skills
  const cleanSkills = useMemo(
    () => (skills || []).map((s) => String(s || '').trim()).filter(Boolean),
    [skills]
  );

  const baseTrack = useMemo(() => {
    if (cleanSkills.length === 0) return [];
    let list = [...cleanSkills];
    while (list.length < 8) {
      list = [...list, ...cleanSkills];
    }
    return list;
  }, [cleanSkills]);

  const marqueeItems = useMemo(() => [...baseTrack, ...baseTrack], [baseTrack]);

  if (cleanSkills.length === 0) return null;

  return (
    <ScrollReveal variant="fade-up" duration={700}>
      <div className="flex items-center gap-2.5 mb-4">
        <div
          aria-hidden="true"
          className="w-6 h-6 rounded-full border-2 border-secondary flex items-center justify-center shrink-0"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-secondary" />
        </div>
        <h2 className="font-heading text-2xl font-bold text-text-primary">
          Skills You&apos;ll Gain
        </h2>
      </div>

      <div className="relative overflow-hidden w-full marquee-mask py-1">
        <div className="animate-marquee motion-reduce:animate-none motion-reduce:flex-wrap gap-3">
          {marqueeItems.map((skill, idx) => (
            <div
              key={`skill-marquee-${idx}-${skill}`}
              className="px-4 py-2.5 rounded-xl bg-bg-surface border border-border-subtle shadow-2xs hover:border-secondary transition-colors inline-flex items-center gap-2.5 shrink-0"
            >
              {renderSkillLogo(skill)}
              <span className="text-sm font-semibold text-text-primary whitespace-nowrap">
                {skill}
              </span>
            </div>
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
};

export default SkillsMarquee;
