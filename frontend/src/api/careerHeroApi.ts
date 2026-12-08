import axios from 'axios';
import { dedupedFetch, invalidateRequestCache } from '../utils/requestCache';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export interface CareerHeroData {
  title: string;
  subtitle: string;
  bgColor: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  stat3Value: string;
  stat3Label: string;
}

export const DEFAULT_CAREER_HERO_DATA: CareerHeroData = {
  title: 'Explore Career Paths',
  subtitle:
    'Discover in-demand careers with structured learning paths designed to take you from beginner to job-ready professional.',
  bgColor: '#8DB600',
  stat1Value: '50,000+',
  stat1Label: 'Active Learners',
  stat2Value: '180,000+',
  stat2Label: 'Job Openings',
  stat3Value: '4.8/5',
  stat3Label: 'Average Rating',
};

const STORAGE_KEY = 'ingage_career_hero_section_data_v1';
const UPDATE_EVENT_NAME = 'ingage_career_hero_updated';

function getAuthHeaders(): Record<string, string> {
  const token =
    localStorage.getItem('ingage_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('auth_token') ||
    sessionStorage.getItem('ingage_token') ||
    sessionStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Read cached or local career hero section data
 */
export function getLocalCareerHeroData(): CareerHeroData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.title || parsed.stat1Value)) {
        return {
          ...DEFAULT_CAREER_HERO_DATA,
          ...parsed,
        };
      }
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_CAREER_HERO_DATA;
}

/**
 * Fetch from API with local cache fallback
 */
export async function getCareerHeroData(): Promise<CareerHeroData> {
  const local = getLocalCareerHeroData();
  return dedupedFetch('career-hero', async () => {
    try {
      const res = await axios.get(`${API_BASE}/careers/hero`);
      if (res.data?.success && res.data?.data) {
        const serverData = res.data.data;
        const merged = { ...DEFAULT_CAREER_HERO_DATA, ...serverData };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch (err) {
      console.warn('Using local career hero cache due to network/server fallback:', err);
    }
    return local;
  });
}

/**
 * Save updated career hero section content to backend + local cache
 */
export async function saveCareerHeroData(data: Partial<CareerHeroData>): Promise<CareerHeroData> {
  invalidateRequestCache('career-hero');
  const current = getLocalCareerHeroData();
  const merged: CareerHeroData = {
    ...current,
    ...data,
  };

  // Immediate local cache update for snappy UI
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME, { detail: merged }));

  try {
    await axios.put(`${API_BASE}/admin/careers/hero`, merged, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    });
  } catch (err) {
    try {
      await axios.put(`${API_BASE}/careers/hero`, merged, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });
    } catch (fallbackErr) {
      console.warn('Backend update notice; local copy active:', fallbackErr);
    }
  }

  return merged;
}

/**
 * Reset career hero section back to default factory settings
 */
export async function resetCareerHeroData(): Promise<CareerHeroData> {
  invalidateRequestCache('career-hero');
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME, { detail: DEFAULT_CAREER_HERO_DATA }));

  try {
    await axios.put(`${API_BASE}/admin/careers/hero`, DEFAULT_CAREER_HERO_DATA, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    });
  } catch (err) {
    try {
      await axios.put(`${API_BASE}/careers/hero`, DEFAULT_CAREER_HERO_DATA, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
      });
    } catch (fallbackErr) {
      console.warn('Server reset failed, kept local default:', fallbackErr);
    }
  }

  return DEFAULT_CAREER_HERO_DATA;
}

/**
 * Subscribe to career hero data updates across tabs and components
 */
export function subscribeToCareerHeroUpdates(callback: (data: CareerHeroData) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<CareerHeroData>;
    if (custom.detail) {
      callback(custom.detail);
    }
  };

  window.addEventListener(UPDATE_EVENT_NAME, handler);
  return () => {
    window.removeEventListener(UPDATE_EVENT_NAME, handler);
  };
}
