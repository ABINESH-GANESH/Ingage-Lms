import axios from 'axios';
import { dedupedFetch, invalidateRequestCache } from '../utils/requestCache';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export interface MissionSectionData {
  imageUrl: string;
  altText: string;
  eyebrow: string;
  title: string;
  description1: string;
  description2: string;
}

export const DEFAULT_MISSION_DATA: MissionSectionData = {
  imageUrl: '/education-industry-mission.jpg',
  altText: 'Bridging the Gap Between Education and Industry',
  eyebrow: 'OUR MISSION & FOUNDATION',
  title: 'Bridging the Gap Between Education and Industry',
  description1:
    'At InGage Technologies, we believe that quality education should go beyond theoretical knowledge. Our mission is to equip students with industry-relevant skills through structured training, practical learning, and technology-driven education.',
  description2:
    'We design and deliver career-focused training programs across emerging technology domains, connecting academic learning with current industry requirements. Our focus is on building technical capabilities, developing problem-solving skills, and preparing learners for evolving career opportunities.',
};

const STORAGE_KEY = 'ingage_mission_section_data_v1';
const UPDATE_EVENT_NAME = 'ingage_mission_section_updated';

/**
 * Read cached or local mission section data
 */
export function getLocalMissionData(): MissionSectionData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.imageUrl || parsed.title)) {
        return {
          ...DEFAULT_MISSION_DATA,
          ...parsed,
        };
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MISSION_DATA;
}

/**
 * Fetch from API with local cache fallback
 */
export async function getMissionData(): Promise<MissionSectionData> {
  const local = getLocalMissionData();
  return dedupedFetch('mission', async () => {
    try {
      const res = await axios.get(`${API_BASE}/mission`);
      if (res.data?.success && res.data?.data) {
        const serverData = res.data.data;
        const merged = { ...DEFAULT_MISSION_DATA, ...serverData };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch {
      // Backend endpoint unreachable or running in static mode - use local cache
    }
    return local;
  });
}

/**
 * Save updated mission section data (Admin only)
 */
export async function saveMissionData(data: MissionSectionData): Promise<boolean> {
  invalidateRequestCache('mission');
  // Always update localStorage first for instantaneous UI update across browser tabs
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME, { detail: data }));
  } catch (err) {
    console.error('Failed to save mission section data locally:', err);
  }

  // Then synchronize with backend
  try {
    const token = localStorage.getItem('ingage_token');
    await axios.put(`${API_BASE}/admin/mission`, data, {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
    return true;
  } catch (err) {
    console.warn('Backend update failed; local storage copy active:', err);
    return true;
  }
}

/**
 * Listen for live updates in real time
 */
export function onMissionUpdated(callback: (data: MissionSectionData) => void): () => void {
  const handler = (e: any) => {
    callback(e.detail || getLocalMissionData());
  };
  window.addEventListener(UPDATE_EVENT_NAME, handler);
  return () => window.removeEventListener(UPDATE_EVENT_NAME, handler);
}

/**
 * Upload an image from device for the Our Mission & Foundation section
 * Tries server upload first (to Cloudinary or local storage), and safely falls back
 * to a base64 Data URL so upload never fails.
 */
export async function uploadMissionImage(file: File): Promise<string> {
  const dataUrlPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });

  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', 'ingage_lms/mission');

    const token = localStorage.getItem('ingage_token');
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await axios.post(`${API_BASE}/upload/image`, formData, { headers });
    if (res.data?.success && (res.data?.url || res.data?.secure_url)) {
      return res.data.secure_url || res.data.url;
    }
  } catch {
    try {
      const fallbackData = new FormData();
      fallbackData.append('file', file);
      fallbackData.append('folder', 'ingage_lms/mission');
      const token = localStorage.getItem('ingage_token');
      const headers: Record<string, string> = {
        'Content-Type': 'multipart/form-data',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await axios.post(`${API_BASE}/upload`, fallbackData, { headers });
      if (res.data?.success && (res.data?.url || res.data?.secure_url)) {
        return res.data.secure_url || res.data.url;
      }
    } catch {
      // Server upload fallback
    }
  }

  const localDataUrl = await dataUrlPromise;
  if (localDataUrl) return localDataUrl;
  throw new Error('Unable to read selected image file.');
}
