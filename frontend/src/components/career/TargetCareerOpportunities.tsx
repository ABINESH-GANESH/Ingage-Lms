import React from 'react';
import { BarChart3, Briefcase, TrendingUp, Users } from 'lucide-react';
import { ScrollReveal } from '../ScrollReveal';

export interface TargetCareerOpportunitiesProps {
  jobOpportunities: string[];
  jobOpenings: string;
  medianSalary: string;
  placementRate: string;
}

function OpenPositionsIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 120"
      className="w-20 h-20 sm:w-24 sm:h-24 select-none pointer-events-none opacity-75"
      fill="none"
    >
      <circle cx="70" cy="60" r="42" stroke="#99C2B8" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="70" y1="60" x2="36" y2="26" stroke="#8FB8AE" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="106" y2="28" stroke="#8FB8AE" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="112" y2="62" stroke="#8FB8AE" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="104" y2="94" stroke="#8FB8AE" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="36" y2="94" stroke="#8FB8AE" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="26" y2="60" stroke="#8FB8AE" strokeWidth="1.2" />

      {/* Center candidate node */}
      <circle cx="70" cy="60" r="18" fill="#E6F4F1" stroke="#4D7C72" strokeWidth="1.5" />
      <circle cx="70" cy="54" r="5" fill="#4D7C72" opacity="0.8" />
      <path d="M59 71c1.8-5.5 6-8 11-8s9.2 2.5 11 8" stroke="#4D7C72" strokeWidth="1.5" strokeLinecap="round" fill="#B8DCD3" />

      {/* Surrounding nodes */}
      <circle cx="36" cy="26" r="10" fill="#FFFFFF" stroke="#4D7C72" strokeWidth="1.3" />
      <circle cx="35" cy="25" r="4" stroke="#4D7C72" strokeWidth="1.3" />
      <line x1="38" y1="28" x2="41" y2="31" stroke="#4D7C72" strokeWidth="1.3" strokeLinecap="round" />

      <rect x="96" y="16" width="20" height="22" rx="3" fill="#D5ECE6" stroke="#4D7C72" strokeWidth="1.2" />
      <rect x="100" y="21" width="4" height="4" rx="0.5" fill="#4D7C72" opacity="0.6" />
      <rect x="108" y="21" width="4" height="4" rx="0.5" fill="#4D7C72" opacity="0.6" />
      <rect x="100" y="28" width="4" height="4" rx="0.5" fill="#4D7C72" opacity="0.6" />
      <rect x="108" y="28" width="4" height="4" rx="0.5" fill="#4D7C72" opacity="0.6" />

      <circle cx="114" cy="62" r="9" fill="#FFFFFF" stroke="#4D7C72" strokeWidth="1.2" />
      <circle cx="114" cy="59" r="2.5" fill="#4D7C72" opacity="0.7" />
      <path d="M109 67c1-2.5 2.8-3.5 5-3.5s4 1 5 3.5" stroke="#4D7C72" strokeWidth="1.2" strokeLinecap="round" />

      <rect x="94" y="84" width="22" height="16" rx="3" fill="#B8DCD3" stroke="#4D7C72" strokeWidth="1.2" />
      <path d="M101 84v-2.5a1.5 1.5 0 0 1 1.5-1.5h5a1.5 1.5 0 0 1 1.5 1.5V84" stroke="#4D7C72" strokeWidth="1.2" />

      <rect x="24" y="84" width="22" height="16" rx="3" fill="#FFFFFF" stroke="#4D7C72" strokeWidth="1.2" />
      <rect x="28" y="92" width="3" height="5" fill="#4D7C72" opacity="0.65" />
      <rect x="33" y="89" width="3" height="8" fill="#4D7C72" opacity="0.8" />
      <rect x="38" y="87" width="3" height="10" fill="#4D7C72" />

      <circle cx="24" cy="60" r="9" fill="#FFFFFF" stroke="#4D7C72" strokeWidth="1.2" />
      <circle cx="24" cy="57.5" r="2.3" fill="#4D7C72" opacity="0.7" />
      <path d="M19.5 65c.8-2.2 2.4-3.2 4.5-3.2s3.7 1 4.5 3.2" stroke="#4D7C72" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function MedianSalaryIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 120"
      className="w-20 h-20 sm:w-24 sm:h-24 select-none pointer-events-none opacity-75"
      fill="none"
    >
      {/* Rising bars */}
      <rect x="20" y="86" width="12" height="24" rx="2" fill="#CFE2F7" />
      <rect x="38" y="74" width="12" height="36" rx="2" fill="#B8D4F4" />
      <rect x="56" y="60" width="12" height="50" rx="2" fill="#9EC3F0" />
      <rect x="74" y="46" width="12" height="64" rx="2" fill="#82B2EC" />
      <rect x="92" y="34" width="12" height="76" rx="2" fill="#6AA1E6" />
      <rect x="110" y="26" width="12" height="84" rx="2" fill="#5290E0" opacity="0.85" />

      {/* Growth arrow */}
      <path
        d="M16 94 L52 66 L74 72 L114 22"
        stroke="#2C5D9E"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M102 22 L116 20 L114 34"
        stroke="#2C5D9E"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Rupee badges */}
      <circle cx="88" cy="22" r="10" fill="#E8F1FC" stroke="#7AA5DA" strokeWidth="1.3" />
      <text x="88" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2C5D9E">
        ₹
      </text>
      <circle cx="48" cy="40" r="8" fill="#E8F1FC" stroke="#7AA5DA" strokeWidth="1.2" />
      <text x="48" y="43.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2C5D9E">
        ₹
      </text>
    </svg>
  );
}

function PlacementRateIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 120"
      className="w-20 h-20 sm:w-24 sm:h-24 select-none pointer-events-none opacity-75"
      fill="none"
    >
      <circle cx="70" cy="60" r="42" stroke="#B6C98C" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="70" y1="60" x2="36" y2="26" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="70" y2="16" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="108" y2="28" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="114" y2="62" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="100" y2="96" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="68" y2="104" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="34" y2="94" stroke="#9EB963" strokeWidth="1.2" />
      <line x1="70" y1="60" x2="24" y2="60" stroke="#9EB963" strokeWidth="1.2" />

      {/* Center group */}
      <circle cx="70" cy="60" r="19" fill="#F4F9E6" stroke="#6E8F24" strokeWidth="1.5" />
      <circle cx="70" cy="53" r="4.5" fill="#6E8F24" opacity="0.85" />
      <circle cx="60" cy="56" r="3.2" fill="#8DB600" opacity="0.8" />
      <circle cx="80" cy="56" r="3.2" fill="#8DB600" opacity="0.8" />
      <path d="M56 71c1.8-5 5.5-7 14-7s12.2 2 14 7" fill="#C7DC96" stroke="#6E8F24" strokeWidth="1.3" />

      {/* Graduation cap */}
      <circle cx="34" cy="26" r="10" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <path d="M27 25l7-3.5 7 3.5-7 3.5-7-3.5z" fill="#8DB600" />

      {/* Handshake / partnership */}
      <circle cx="70" cy="16" r="9" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <path d="M65 16h10M67 14l3 4 3-4" stroke="#6E8F24" strokeWidth="1.3" strokeLinecap="round" />

      {/* Trophy */}
      <circle cx="114" cy="62" r="10" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <path d="M110 58h8v3a4 4 0 0 1-8 0v-3zM114 65v3M111 68h6" stroke="#6E8F24" strokeWidth="1.3" strokeLinecap="round" />

      {/* Medal */}
      <circle cx="98" cy="96" r="9" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <circle cx="98" cy="94" r="3.5" fill="#C7DC96" stroke="#6E8F24" strokeWidth="1.1" />

      {/* Gauge */}
      <circle cx="68" cy="104" r="9" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <path d="M62 106a6 6 0 0 1 12 0" stroke="#6E8F24" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="68" y1="106" x2="71" y2="101" stroke="#6E8F24" strokeWidth="1.4" strokeLinecap="round" />

      {/* Network nodes */}
      <circle cx="108" cy="28" r="9" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <circle cx="108" cy="26" r="2.2" fill="#6E8F24" />
      <path d="M103.5 32c1-2 2.5-2.8 4.5-2.8s3.5.8 4.5 2.8" stroke="#6E8F24" strokeWidth="1.2" strokeLinecap="round" />

      <circle cx="24" cy="60" r="10" fill="#FFFFFF" stroke="#6E8F24" strokeWidth="1.2" />
      <path d="M18 59l6-3 6 3-6 3-6-3z" fill="#A5C954" />
    </svg>
  );
}

export const TargetCareerOpportunities: React.FC<TargetCareerOpportunitiesProps> = ({
  jobOpportunities,
  jobOpenings,
  medianSalary,
  placementRate,
}) => {
  const singleRole = jobOpportunities.length === 1;

  return (
    <div>
      <ScrollReveal variant="fade-up" duration={700}>
        <div className="flex items-center gap-2.5 mb-2">
          <Briefcase className="w-6 h-6 text-secondary" aria-hidden="true" />
          <h2 className="font-heading text-2xl font-bold text-text-primary">
            Target Career Opportunities
          </h2>
        </div>
        <p className="text-sm text-text-secondary mb-6">
          Upon completion, you&apos;ll be qualified for these in-demand roles:
        </p>
      </ScrollReveal>

      {/* Role Cards */}
      <div
        className={`grid grid-cols-1 ${singleRole ? '' : 'sm:grid-cols-2'} gap-4 mb-6`}
      >
        {jobOpportunities.map((title, idx) => (
          <ScrollReveal
            key={`job-${idx}-${title}`}
            variant="scale-up"
            staggerIndex={idx % 4}
            staggerStep={80}
            duration={650}
          >
            <div className="p-4 sm:px-5 bg-bg-surface border border-border-subtle rounded-2xl flex items-center gap-3.5 shadow-2xs hover:border-border-strong transition-colors">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-secondary-soft text-secondary-dark flex items-center justify-center shrink-0"
              >
                <Briefcase className="w-5 h-5" />
              </div>
              <span className="font-bold text-text-primary text-sm sm:text-base">{title}</span>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* 3 Illustrated Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Open Positions */}
        <ScrollReveal variant="scale-up" staggerIndex={0} staggerStep={90} duration={650}>
          <div className="relative h-full min-h-[124px] p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/50 via-white to-emerald-100/70 border border-emerald-200/80 flex flex-col justify-between overflow-hidden">
            <div className="relative z-10 flex items-center gap-2 text-emerald-700" aria-hidden="true">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="relative z-10 mt-4">
              <div className="font-heading text-xl font-extrabold text-text-primary leading-tight whitespace-nowrap">
                {jobOpenings}
              </div>
              <div className="text-xs text-text-secondary font-medium mt-1 whitespace-nowrap">
                Open Positions
              </div>
            </div>
            <div className="absolute right-2 bottom-1.5 pointer-events-none">
              <OpenPositionsIllustration />
            </div>
          </div>
        </ScrollReveal>

        {/* Card 2: Median Salary */}
        <ScrollReveal variant="scale-up" staggerIndex={1} staggerStep={90} duration={650}>
          <div className="relative h-full min-h-[124px] p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50/50 via-white to-blue-100/70 border border-blue-200/80 flex flex-col justify-between overflow-hidden">
            <div className="relative z-10 flex items-center gap-2 text-primary" aria-hidden="true">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="relative z-10 mt-4">
              <div className="font-heading text-lg sm:text-xl font-extrabold text-text-primary leading-tight whitespace-nowrap">
                {medianSalary}
              </div>
              <div className="text-xs text-text-secondary font-medium mt-1 whitespace-nowrap">
                Median Salary
              </div>
            </div>
            <div className="absolute right-2 bottom-1.5 pointer-events-none">
              <MedianSalaryIllustration />
            </div>
          </div>
        </ScrollReveal>

        {/* Card 3: Placement Rate */}
        <ScrollReveal variant="scale-up" staggerIndex={2} staggerStep={90} duration={650}>
          <div className="relative h-full min-h-[124px] p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-lime-50/50 via-white to-lime-100/70 border border-lime-border flex flex-col justify-between overflow-hidden">
            <div className="relative z-10 flex items-center gap-2 text-secondary-dark" aria-hidden="true">
              <Users className="w-5 h-5" />
            </div>
            <div className="relative z-10 mt-4">
              <div className="font-heading text-xl font-extrabold text-text-primary leading-tight whitespace-nowrap">
                {placementRate}
              </div>
              <div className="text-xs text-text-secondary font-medium mt-1 whitespace-nowrap">
                Placement Rate
              </div>
            </div>
            <div className="absolute right-2 bottom-1.5 pointer-events-none">
              <PlacementRateIllustration />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
};

export default TargetCareerOpportunities;
