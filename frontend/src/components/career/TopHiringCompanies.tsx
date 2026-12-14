import React from 'react';
import { Award } from 'lucide-react';
import { ScrollReveal } from '../ScrollReveal';

interface HiringCompany {
  name: string;
  renderLogo: () => React.ReactNode;
}

const TOP_HIRING_COMPANIES: HiringCompany[] = [
  {
    name: 'Amazon',
    renderLogo: () => (
      <svg className="h-7 w-auto" viewBox="0 0 120 38" role="img" aria-label="Amazon">
        <text
          x="10"
          y="22"
          fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          fontWeight="800"
          fontSize="21"
          letterSpacing="-0.5"
          fill="#172B4D"
        >
          amazon
        </text>
        <path
          d="M22 27.5c14 7.5 34 7.8 49 0.5"
          fill="none"
          stroke="#FF9900"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M66 25.5l6.5 1.8-3.2 5.7"
          fill="none"
          stroke="#FF9900"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Infosys',
    renderLogo: () => (
      <svg className="h-7 w-auto" viewBox="0 0 115 36" role="img" aria-label="Infosys">
        <text
          x="8"
          y="25"
          fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          fontWeight="800"
          fontSize="22"
          letterSpacing="-0.4"
          fill="#007CC3"
        >
          Infosys
        </text>
      </svg>
    ),
  },
  {
    name: 'TCS',
    renderLogo: () => (
      <svg className="h-7 w-auto" viewBox="0 0 110 36" role="img" aria-label="TCS">
        <text
          x="12"
          y="25"
          fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          fontWeight="900"
          fontSize="22"
          letterSpacing="1.5"
          fill="#143B7D"
        >
          tcs
        </text>
        <circle cx="64" cy="11" r="2.8" fill="#E11D48" />
        <circle cx="72" cy="11" r="2.8" fill="#0284C7" />
        <circle cx="80" cy="11" r="2.8" fill="#8DB600" />
      </svg>
    ),
  },
  {
    name: 'Wipro',
    renderLogo: () => (
      <div className="flex items-center gap-2" aria-label="Wipro">
        <svg className="h-7 w-7 shrink-0" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="6" r="2.5" fill="#7C3AED" />
          <circle cx="26.5" cy="9.5" r="2.5" fill="#EC4899" />
          <circle cx="30" cy="18" r="2.5" fill="#F59E0B" />
          <circle cx="26.5" cy="26.5" r="2.5" fill="#10B981" />
          <circle cx="18" cy="30" r="2.5" fill="#0EA5E9" />
          <circle cx="9.5" cy="26.5" r="2.5" fill="#3B82F6" />
          <circle cx="6" cy="18" r="2.5" fill="#6366F1" />
          <circle cx="9.5" cy="9.5" r="2.5" fill="#A855F7" />
        </svg>
        <span className="font-heading font-bold text-lg tracking-tight text-[#172B4D]">
          wipro
        </span>
      </div>
    ),
  },
  {
    name: 'Google',
    renderLogo: () => (
      <div className="flex items-center gap-2" aria-label="Google">
        <img
          src="/logos/google-logo.jpg"
          alt=""
          aria-hidden="true"
          className="h-6 w-6 rounded-sm object-contain shrink-0"
          loading="lazy"
        />
        <span className="font-heading font-semibold text-base text-[#5E5E5E]">
          Google
        </span>
      </div>
    ),
  },
  {
    name: 'Microsoft',
    renderLogo: () => (
      <div className="flex items-center gap-2" aria-label="Microsoft">
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
          <rect x="1" y="1" width="9" height="9" fill="#F25022" rx="0.5" />
          <rect x="11" y="1" width="9" height="9" fill="#7FBA00" rx="0.5" />
          <rect x="1" y="11" width="9" height="9" fill="#00A4EF" rx="0.5" />
          <rect x="11" y="11" width="9" height="9" fill="#FFB900" rx="0.5" />
        </svg>
        <span className="font-heading font-semibold text-base text-[#5E5E5E]">
          Microsoft
        </span>
      </div>
    ),
  },
  {
    name: 'IBM',
    renderLogo: () => (
      <img
        src="/logos/ibm-logo.png"
        alt="IBM"
        className="h-6 w-auto object-contain"
        loading="lazy"
      />
    ),
  },
  {
    name: 'NVIDIA',
    renderLogo: () => (
      <img
        src="/logos/nvidia.svg"
        alt="NVIDIA"
        className="h-6 w-auto object-contain"
        loading="lazy"
      />
    ),
  },
];

export const TopHiringCompanies: React.FC = () => {
  const repeatedCompanies = [...TOP_HIRING_COMPANIES, ...TOP_HIRING_COMPANIES];

  return (
    <div>
      <ScrollReveal variant="fade-up" duration={700}>
        <div className="flex items-center gap-2.5 mb-2">
          <Award className="w-6 h-6 text-secondary" aria-hidden="true" />
          <h2 className="font-heading text-2xl font-bold text-text-primary">
            Top Hiring Companies
          </h2>
        </div>
        <p className="text-sm text-text-secondary mb-6">
          Our graduates are working at leading companies worldwide
        </p>
      </ScrollReveal>

      <div className="relative overflow-hidden w-full marquee-mask py-1">
        <div className="animate-marquee motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:justify-center gap-4">
          {repeatedCompanies.map((company, idx) => (
            <div
              key={`${company.name}-${idx}`}
              className="w-44 sm:w-48 h-20 px-5 rounded-2xl bg-bg-surface border border-border-subtle shadow-2xs hover:border-secondary transition-colors flex items-center justify-center shrink-0"
            >
              {company.renderLogo()}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TopHiringCompanies;
