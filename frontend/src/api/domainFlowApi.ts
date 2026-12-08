import axios from 'axios';
import { dedupedFetch, invalidateRequestCache } from '../utils/requestCache';
import {
  FLOW_DEPARTMENTS,
  FLOW_STAGES,
  DepartmentOption,
  StageOption,
  isValidCareerItem,
} from '../data/domainFlowConfig';

export const DEFAULT_TECHNOLOGY_DOMAINS = [
  'Data & AI',
  'Software Engineering',
  'Cloud Computing',
  'Cloud & DevOps',
  'Cybersecurity',
  'Artificial Intelligence',
  'Data Science',
  'Design & Creative',
  'Full Stack Development',
  'C Programing',
  'Technology',
];

export interface FlowSectionMeta {
  label: string;
  heading: string;
  subtitle: string;
}

export interface CustomDomainItem {
  name: string;
  description?: string;
  thumbnail?: string;
  thumbnailFit?: 'contain' | 'cover';
  active?: boolean;
}

export interface DetailsPaymentConfig extends FlowSectionMeta {
  paymentSuccessTitle: string;
  paymentSuccessMessage: string;
  paymentSuccessCta: string;
  paymentFailedTitle: string;
  paymentFailedMessage: string;
  paymentRetryCta: string;
}

export interface DomainFlowConfigData {
  badgeText: string;
  browseAllLabel: string;
  steps: {
    domain: FlowSectionMeta;
    stage: FlowSectionMeta;
    department: FlowSectionMeta;
    courses: FlowSectionMeta;
    detailsPayment: DetailsPaymentConfig;
  };
  customDomains: CustomDomainItem[];
  hiddenDomains?: string[];
  stages: Array<StageOption & { active?: boolean }>;
  departments: Array<DepartmentOption & { active?: boolean }>;
}

export const DEFAULT_DOMAIN_FLOW_CONFIG: DomainFlowConfigData = {
  badgeText: 'GUIDED CAREER & COURSE FINDER',
  browseAllLabel: 'Browse All Courses',
  steps: {
    domain: {
      label: 'Choose Domain',
      heading: 'Step 1: Choose Your Learning Domain',
      subtitle: 'Select your technology domain to begin a personalized Domain → Stage → Department learning path.',
    },
    stage: {
      label: 'Choose Stage',
      heading: 'Step 2: Choose Your Skill Stage',
      subtitle: 'Pick Stage 1 (Beginner), Stage 2 (Intermediate), or Stage 3 (Advanced) to match your experience.',
    },
    department: {
      label: 'Choose Department',
      heading: 'Step 3: Choose Your Department',
      subtitle: 'Select your engineering or academic department to filter the most relevant courses for you.',
    },
    courses: {
      label: 'Course Listing',
      heading: 'Step 4: Explore Matching Courses',
      subtitle: 'Select any course below to view full Course Details, syllabus, and enroll.',
    },
    detailsPayment: {
      label: 'Details & Payment',
      heading: 'Step 5 & 6: Course Details & Payment Checkout',
      subtitle: 'Students review full course details, enroll or pay via Razorpay, and proceed based on Payment Successful? (Yes → Start Learning / No → Retry).',
      paymentSuccessTitle: 'Payment Successful!',
      paymentSuccessMessage: 'You are now actively enrolled in your course.',
      paymentSuccessCta: 'Start Learning',
      paymentFailedTitle: 'Payment Failed',
      paymentFailedMessage: 'Your payment could not be completed.',
      paymentRetryCta: 'Try Again',
    },
  },
  customDomains: [],
  hiddenDomains: [],
  stages: FLOW_STAGES.map((s) => ({ ...s, active: true })),
  departments: FLOW_DEPARTMENTS.map((d) => ({ ...d, active: true })),
};

const STORAGE_KEY = 'ingage_domain_flow_config_v1';
const UPDATE_EVENT = 'ingage_domain_flow_updated';
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function mergeWithDefaults(partial: Partial<DomainFlowConfigData> | null | undefined): DomainFlowConfigData {
  if (!partial) return DEFAULT_DOMAIN_FLOW_CONFIG;
  return {
    badgeText: partial.badgeText || DEFAULT_DOMAIN_FLOW_CONFIG.badgeText,
    browseAllLabel: partial.browseAllLabel || DEFAULT_DOMAIN_FLOW_CONFIG.browseAllLabel,
    steps: {
      domain: { ...DEFAULT_DOMAIN_FLOW_CONFIG.steps.domain, ...(partial.steps?.domain || {}) },
      stage: { ...DEFAULT_DOMAIN_FLOW_CONFIG.steps.stage, ...(partial.steps?.stage || {}) },
      department: { ...DEFAULT_DOMAIN_FLOW_CONFIG.steps.department, ...(partial.steps?.department || {}) },
      courses: { ...DEFAULT_DOMAIN_FLOW_CONFIG.steps.courses, ...(partial.steps?.courses || {}) },
      detailsPayment: {
        ...DEFAULT_DOMAIN_FLOW_CONFIG.steps.detailsPayment,
        ...(partial.steps?.detailsPayment || {}),
      },
    },
    customDomains: Array.isArray(partial.customDomains) ? partial.customDomains : [],
    hiddenDomains: Array.isArray(partial.hiddenDomains) ? partial.hiddenDomains : [],
    stages:
      Array.isArray(partial.stages) && partial.stages.length > 0
        ? partial.stages.map((st, idx) => ({
            ...(DEFAULT_DOMAIN_FLOW_CONFIG.stages[idx] || DEFAULT_DOMAIN_FLOW_CONFIG.stages[0]),
            ...st,
          }))
        : DEFAULT_DOMAIN_FLOW_CONFIG.stages,
    departments:
      Array.isArray(partial.departments) && partial.departments.length > 0
        ? partial.departments
        : DEFAULT_DOMAIN_FLOW_CONFIG.departments,
  };
}

export function getLocalDomainFlowConfig(): DomainFlowConfigData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return mergeWithDefaults(JSON.parse(raw));
    }
  } catch {
    // ignore
  }
  return DEFAULT_DOMAIN_FLOW_CONFIG;
}

export async function getDomainFlowConfig(): Promise<DomainFlowConfigData> {
  const local = getLocalDomainFlowConfig();
  return dedupedFetch('domain-flow', async () => {
    try {
      const res = await axios.get(`${API_BASE}/domain-flow`);
      if (res.data?.success && res.data?.data) {
        const merged = mergeWithDefaults(res.data.data);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch {}
        return merged;
      }
    } catch {
      // fallback to local cache / default
    }
    return local;
  });
}

export async function saveDomainFlowConfig(config: DomainFlowConfigData): Promise<DomainFlowConfigData> {
  const normalized = mergeWithDefaults(config);
  invalidateRequestCache('domain-flow');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: normalized }));
  } catch {}

  const token = localStorage.getItem('ingage_token');
  await axios.put(`${API_BASE}/admin/domain-flow`, normalized, {
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
    },
  });

  return normalized;
}

export function subscribeDomainFlowUpdated(cb: (cfg: DomainFlowConfigData) => void): () => void {
  const handler = (e: any) => {
    cb(mergeWithDefaults(e?.detail || getLocalDomainFlowConfig()));
  };
  const storageHandler = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cb(getLocalDomainFlowConfig());
    }
  };
  window.addEventListener(UPDATE_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(UPDATE_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

/**
 * Merge & deduplicate domain names case-insensitively while preserving clean display labels.
 */
export function mergeDomainOptions(...groups: Array<Array<string | undefined | null> | undefined>): string[] {
  const seen = new Map<string, string>();
  for (const grp of groups) {
    if (!Array.isArray(grp)) continue;
    for (const raw of grp) {
      const trimmed = String(raw || '').trim();
      if (!trimmed || trimmed.toLowerCase() === 'undefined') continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values());
}

/**
 * Fetch all live Technology Domains from Domain Flow config, Careers, and Categories.
 */
export async function fetchAllAvailableDomains(): Promise<string[]> {
  const collected: string[] = [];
  const localFlow = getLocalDomainFlowConfig();
  for (const cd of localFlow.customDomains || []) {
    if (cd.name && cd.active !== false) collected.push(cd.name.trim());
  }

  const token = typeof window !== 'undefined' ? localStorage.getItem('ingage_token') : null;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    const [flowCfg, careersRes, catsRes] = await Promise.all([
      getDomainFlowConfig().catch(() => null),
      axios.get(`${API_BASE}/admin/careers`, { headers: authHeaders }).catch(() =>
        axios.get(`${API_BASE}/careers`, { params: { size: 100 } }).catch(() => null)
      ),
      axios.get(`${API_BASE}/admin/categories`, { headers: authHeaders }).catch(() => null),
    ]);

    for (const cd of flowCfg?.customDomains || []) {
      if (cd.name && cd.active !== false) collected.push(cd.name.trim());
    }

    const rawCareers = Array.isArray(careersRes?.data)
      ? careersRes.data
      : Array.isArray(careersRes?.data?.careers)
      ? careersRes.data.careers
      : Array.isArray(careersRes?.data?.content)
      ? careersRes.data.content
      : Array.isArray(careersRes?.data?.data)
      ? careersRes.data.data
      : [];

    for (const c of rawCareers) {
      const cat = String(c?.category || '').trim();
      if (cat && cat.toLowerCase() !== 'undefined') collected.push(cat);
    }

    const rawCats = Array.isArray(catsRes?.data)
      ? catsRes.data
      : Array.isArray(catsRes?.data?.categories)
      ? catsRes.data.categories
      : Array.isArray(catsRes?.data?.data)
      ? catsRes.data.data
      : [];

    for (const catObj of rawCats) {
      const name = String(catObj?.name || '').trim();
      if (name && catObj?.active !== false) collected.push(name);
    }
  } catch {
    // defaults merged below
  }

  return mergeDomainOptions(collected, DEFAULT_TECHNOLOGY_DOMAINS);
}

/**
 * Fetch strictly the live domains currently displayed in the Explore Learning Domains section.
 */
export async function fetchExploreLearningDomains(): Promise<string[]> {
  let flowCfg = getLocalDomainFlowConfig();
  let rawCareers: any[] = [];

  try {
    const [remoteFlow, careersRes] = await Promise.all([
      getDomainFlowConfig().catch(() => null),
      axios
        .get(`${API_BASE}/careers`, {
          params: { size: 100, sortBy: 'displayOrder', sortDir: 'asc' },
        })
        .catch(() => null),
    ]);
    if (remoteFlow) flowCfg = remoteFlow;
    rawCareers = Array.isArray(careersRes?.data?.content)
      ? careersRes.data.content
      : Array.isArray(careersRes?.data)
      ? careersRes.data
      : [];
  } catch {
    // fallback to local config
  }

  const validCareers = rawCareers.filter(isValidCareerItem);
  return buildDomainGroups(validCareers, flowCfg, false).map((d) => d.name);
}

/**
 * Normalize single string or array department values into a clean, deduplicated string array.
 */
export function normalizeCareerDepartments(
  department?: string | null,
  departments?: Array<string | undefined | null> | null
): string[] {
  const splitSingle = department
    ? String(department)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && s.toLowerCase() !== 'all')
    : [];
  const fromArray = Array.isArray(departments)
    ? departments
        .map((d) => String(d || '').trim())
        .filter((s) => s && s.toLowerCase() !== 'all')
    : [];
  return mergeDomainOptions(fromArray, splitSingle);
}

export interface DomainGroupItem {
  name: string;
  description?: string;
  thumbnail?: string;
  thumbnailFit?: 'contain' | 'cover';
  active: boolean;
  isCustom: boolean;
  count: number;
  sampleTitles: string[];
  skills: string[];
}

/**
 * Derive live Technology Domains by grouping active careers and merging Admin Domain Flow customizations.
 */
export function buildDomainGroups(
  careers: Array<{
    title?: string;
    category?: string;
    skills?: string[];
  }>,
  flowConfig: DomainFlowConfigData,
  includeInactive = false
): DomainGroupItem[] {
  const map = new Map<string, DomainGroupItem>();

  for (const c of careers || []) {
    const cat = String(c?.category || 'Technology').trim() || 'Technology';
    const mapKey = cat.toLowerCase();
    const existing = map.get(mapKey) || {
      name: cat,
      active: true,
      isCustom: false,
      count: 0,
      sampleTitles: [],
      skills: [],
    };
    existing.count += 1;
    if (c?.title && existing.sampleTitles.length < 2) {
      existing.sampleTitles.push(c.title);
    }
    for (const sk of c?.skills || []) {
      if (sk && !existing.skills.includes(sk) && existing.skills.length < 4) {
        existing.skills.push(sk);
      }
    }
    map.set(mapKey, existing);
  }

  for (const cd of flowConfig?.customDomains || []) {
    const displayName = String(cd?.name || '').trim();
    if (!displayName) continue;
    const mapKey = displayName.toLowerCase();
    const existing = map.get(mapKey);
    if (existing) {
      existing.name = displayName;
      existing.description = cd.description || existing.description;
      existing.thumbnail = cd.thumbnail || existing.thumbnail;
      existing.thumbnailFit = 'cover';
      existing.active = cd.active !== false;
      existing.isCustom = true;
    } else {
      map.set(mapKey, {
        name: displayName,
        description: cd.description,
        thumbnail: cd.thumbnail,
        thumbnailFit: 'cover',
        active: cd.active !== false,
        isCustom: true,
        count: 0,
        sampleTitles: [],
        skills: [],
      });
    }
  }

  const hiddenSet = new Set(
    (flowConfig?.hiddenDomains || []).map((h) => String(h || '').trim().toLowerCase()).filter(Boolean)
  );

  return Array.from(map.values())
    .filter((d) => !hiddenSet.has(d.name.toLowerCase()) && (includeInactive || d.active))
    .sort((a, b) => b.count - a.count);
}

/**
 * Fetch all live Departments configured in Domain Flow combined with defaults and any existing career tags.
 */
export async function fetchAllAvailableDepartments(): Promise<
  Array<{ id: string; code: string; name: string }>
> {
  const deptMap = new Map<string, { id: string; code: string; name: string }>();

  const register = (idRaw: string, codeRaw?: string, nameRaw?: string) => {
    const id = String(idRaw || '').trim();
    if (!id || id.toLowerCase() === 'all') return;
    const key = id.toLowerCase();
    if (!deptMap.has(key)) {
      deptMap.set(key, {
        id,
        code: String(codeRaw || id).trim(),
        name: String(nameRaw || id).trim(),
      });
    }
  };

  for (const d of getLocalDomainFlowConfig().departments || []) {
    if ((d as any).active !== false) register(d.id, d.code, d.name);
  }

  try {
    const flowCfg = await getDomainFlowConfig();
    for (const d of flowCfg?.departments || []) {
      if ((d as any).active !== false) register(d.id, d.code, d.name);
    }
  } catch {
    // keep local / default options
  }

  for (const d of FLOW_DEPARTMENTS) {
    register(d.id, d.code, d.name);
  }

  return Array.from(deptMap.values());
}
