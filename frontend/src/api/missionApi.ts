import axios from 'axios';
import { dedupedFetch, invalidateRequestCache } from '../utils/requestCache';
import { API_BASE_URL } from '../utils/apiBase';
import { uploadToCloudinary } from '../services/cloudinaryService';

const API_BASE = API_BASE_URL;

export interface MissionMetric {
  value: string;
  label: string;
  color?: 'navy' | 'lime' | 'cyan';
}

export interface MissionSectionData {
  imageUrl: string;
  altText: string;
  eyebrow: string;
  title: string;
  description1: string;
  description2: string;
  metrics?: MissionMetric[];
}

export const DEFAULT_MISSION_DATA: MissionSectionData = {
  imageUrl: '/education-industry-mission.jpg',
  altText: 'Bridging the Gap Between Education and Industry',
  eyebrow: 'INDUSTRY ALIGNMENT',
  title: 'Bridging the Gap Between Education and Industry',
  description1:
    'We partner with 1,750+ colleges and enterprise hiring teams to deliver Centers of Excellence labs, live capstone projects, and placement readiness.',
  description2: '',
  metrics: [
    { value: '1,750+', label: 'Partner Colleges', color: 'navy' },
    { value: '75+', label: 'CoE Labs Built', color: 'lime' },
    { value: '85%', label: 'Placement Rate', color: 'cyan' },
  ],
};

const STORAGE_KEY = 'ingage_mission_section_data_v2';
const UPDATE_EVENT_NAME = 'ingage_mission_section_updated';

function normalizeMissionImageUrl(url?: string): string {
  if (!url) return DEFAULT_MISSION_DATA.imageUrl;
  if (url.includes('image-1795674761187-556822363.png')) {
    return '/mission-featured.png';
  }
  return url;
}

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
          imageUrl: normalizeMissionImageUrl(parsed.imageUrl),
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
        const merged = {
          ...DEFAULT_MISSION_DATA,
          ...serverData,
          imageUrl: normalizeMissionImageUrl(serverData.imageUrl),
        };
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
  try {
    const result = await uploadToCloudinary(file, {
      folder: 'ingage_lms/mission',
      resourceType: 'image',
    });
    if (result?.secure_url || result?.url) {
      return result.secure_url || result.url;
    }
  } catch (err) {
    console.warn('Mission image upload failed, falling back to local preview:', err);
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) resolve(reader.result as string);
      else reject(new Error('Unable to read selected image file.'));
    };
    reader.onerror = () => reject(new Error('Unable to read selected image file.'));
    reader.readAsDataURL(file);
  });
}
