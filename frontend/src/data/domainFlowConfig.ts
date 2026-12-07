import { CareerDto } from '../api/careerApi';

export type FlowStep = 'domain' | 'stage' | 'department' | 'courses';

export interface StageOption {
  id: 'Beginner' | 'Intermediate' | 'Advanced';
  stageNumber: string;
  title: string;
  shortLabel: string;
  description: string;
  highlights: string[];
  accentBg: string;
  accentText: string;
  borderClass: string;
}

export interface DepartmentOption {
  id: string;
  code: string;
  name: string;
  description: string;
  keywords: string[];
}

export const FLOW_STAGES: StageOption[] = [
  {
    id: 'Beginner',
    stageNumber: 'Stage 1',
    title: 'Stage 1 - Beginner',
    shortLabel: 'Beginner',
    description: 'Start from core fundamentals, guided labs, and foundational concepts with zero prerequisites.',
    highlights: ['Core Foundations', 'Step-by-step Labs', 'Starter Projects'],
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    borderClass: 'border-emerald-200 hover:border-emerald-400',
  },
  {
    id: 'Intermediate',
    stageNumber: 'Stage 2',
    title: 'Stage 2 - Intermediate',
    shortLabel: 'Intermediate',
    description: 'Build production workflows, real-world engineering projects, and role-ready technical depth.',
    highlights: ['Real-World Workflows', 'Industry Toolchains', 'Portfolio Builds'],
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-700',
    borderClass: 'border-blue-200 hover:border-blue-400',
  },
  {
    id: 'Advanced',
    stageNumber: 'Stage 3',
    title: 'Stage 3 - Advanced',
    shortLabel: 'Advanced',
    description: 'Master scalable system architecture, enterprise cloud deployments, and specialist roles.',
    highlights: ['System Architecture', 'Enterprise Scale', 'Specialist Tracks'],
    accentBg: 'bg-purple-50',
    accentText: 'text-purple-700',
    borderClass: 'border-purple-200 hover:border-purple-400',
  },
];

export const FLOW_DEPARTMENTS: DepartmentOption[] = [
  {
    id: 'CSE',
    code: 'CSE',
    name: 'Computer Science & Engineering',
    description: 'Software development, algorithms, AI, cloud architecture, and cybersecurity tracks.',
    keywords: ['software', 'full stack', 'java', 'c++', 'c program', 'cloud', 'ai', 'cybersecurity', 'data', 'ar/vr', 'ar', 'vr', 'system'],
  },
  {
    id: 'IT',
    code: 'IT',
    name: 'Information Technology',
    description: 'Enterprise networking, cloud infrastructure, full-stack web apps, and IT security.',
    keywords: ['network', 'it ', 'cloud', 'web', 'full stack', 'java', 'cybersecurity', 'data', 'software', 'support'],
  },
  {
    id: 'AI & DS',
    code: 'AI & DS',
    name: 'AI & Data Science',
    description: 'Generative AI, LLMs, data analytics, business intelligence, and machine learning.',
    keywords: ['ai', 'artificial intelligence', 'data', 'machine learning', 'analytics', 'llm', 'bi', 'ar/vr', '3d'],
  },
  {
    id: 'ECE',
    code: 'ECE',
    name: 'Electronics & Communication',
    description: 'Networking engineering, embedded C++, hardware infrastructure, and security systems.',
    keywords: ['network', 'c++', 'c program', 'hardware', 'cybersecurity', 'cloud', 'iot', 'ar/vr', 'system'],
  },
  {
    id: 'EEE',
    code: 'EEE',
    name: 'Electrical & Electronics',
    description: 'System automation, embedded programming, industrial data analytics, and cloud telemetry.',
    keywords: ['c++', 'c program', 'network', 'cloud', 'data', 'automation', 'system'],
  },
  {
    id: 'Mechanical',
    code: 'MECH',
    name: 'Mechanical Engineering',
    description: '3D CAD modelling, spatial AR/VR simulation, XR graphics, and computational programming.',
    keywords: ['3d', 'modelling', 'ar/vr', 'xr', 'design', 'c++', 'c program', 'simulation', 'data'],
  },
  {
    id: 'MBA / General',
    code: 'MBA',
    name: 'MBA & General Management',
    description: 'Data analytics & BI, UI/UX product design, AI productivity, and leadership tracks.',
    keywords: ['business', 'management', 'design', 'ui/ux', 'product', 'data', 'analytics', 'bi', 'ai'],
  },
];

/**
 * Filter out placeholder/invalid test records (e.g. slug === 'undefined').
 */
export function isValidCareerItem(item: CareerDto): boolean {
  const slug = String(item.slug || '').trim().toLowerCase();
  const title = String(item.title || '').trim().toLowerCase();
  return Boolean(slug && slug !== 'undefined' && title && title !== 'undefined');
}

/**
 * Check whether a career matches a selected Stage ('All' | 'Beginner' | 'Intermediate' | 'Advanced').
 */
export function matchesStage(item: CareerDto, selectedStage: string): boolean {
  if (!selectedStage || selectedStage === 'All') return true;
  const lvl = String(item.level || '').toLowerCase();
  const target = selectedStage.toLowerCase();

  if (target === 'beginner') {
    return lvl.includes('beginner') || lvl.includes('introductory') || lvl.includes('all');
  }
  if (target === 'intermediate') {
    return lvl.includes('intermediate') || lvl.includes('beginner to advanced') || lvl.includes('all');
  }
  if (target === 'advanced') {
    return lvl.includes('advanced') || lvl.includes('all');
  }
  return lvl.includes(target);
}

/**
 * Check whether a career matches a selected Department.
 * Honors explicit backend `department`/`departments` if assigned in Admin,
 * otherwise intelligently infers compatibility from real category/title/skills.
 */
export function matchesDepartment(item: CareerDto, selectedDepartment: string): boolean {
  if (!selectedDepartment || selectedDepartment === 'All') return true;

  const target = selectedDepartment.toLowerCase();
  const splitSingle = String(item.department || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const explicitDepts = Array.from(
    new Set([
      ...splitSingle,
      ...(Array.isArray(item.departments)
        ? item.departments.map((d) => String(d).trim().toLowerCase()).filter(Boolean)
        : []),
    ])
  );

  if (explicitDepts.length > 0) {
    return explicitDepts.includes(target) || explicitDepts.includes('all');
  }

  const deptObj = FLOW_DEPARTMENTS.find(
    (d) => d.id.toLowerCase() === target || d.code.toLowerCase() === target
  );
  if (!deptObj) return true;

  const haystack = `${item.title || ''} ${item.category || ''} ${item.description || ''} ${(item.skills || []).join(' ')}`.toLowerCase();
  return deptObj.keywords.some((kw) => haystack.includes(kw));
}

/**
 * Check whether a career matches a selected Domain ('All' or domain name).
 */
export function matchesDomain(item: CareerDto, selectedDomain: string): boolean {
  if (!selectedDomain || selectedDomain === 'All') return true;
  return String(item.category || '').trim().toLowerCase() === selectedDomain.trim().toLowerCase();
}
