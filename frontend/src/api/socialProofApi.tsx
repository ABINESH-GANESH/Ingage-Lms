import React from 'react';
import axios from 'axios';
import { dedupedFetch, invalidateRequestCache } from '../utils/requestCache';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export interface HiringPartnerItem {
  id: string;
  name: string;
  presetKey?: string;
  logoUrl?: string; // Custom uploaded or external image URL
}

export interface SocialProofData {
  rating: string;
  ratingMax: string;
  starCount: number;
  reviewCountText: string;
  alumniText: string;
  avatarBadgeText: string;
  avatars: string[];
  partnerLabel: string;
  partners: HiringPartnerItem[];
}

export const PRESET_PARTNER_LOGOS: Record<string, { name: string; logo: React.ReactNode }> = {
  intel: {
    name: 'Intel',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#0071C5" aria-label="Intel">
        <path d="M12.8 5.7c-.5-.2-1.3-.3-2.1-.3-2.5 0-4.1 1.4-4.1 3.7 0 2.2 1.6 3.6 4.1 3.6.8 0 1.6-.1 2.1-.3v-1.4c-.5.2-1.2.3-1.8.3-1.5 0-2.5-.7-2.5-2.2 0-1.4.9-2.2 2.5-2.2.6 0 1.3.1 1.8.3V5.7zM2.8 7.3h1.6V15H2.8V7.3zm.8-3.4c-.6 0-1 .4-1 1s.4 1 1 1 1-.4 1-1-.4-1-1-1zm14.8 5c-.7-.7-1.7-1.1-2.9-1.1-2.4 0-4 1.7-4 4.1 0 2.4 1.6 4.1 4 4.1 1.2 0 2.2-.4 2.9-1.1v1h1.6V7.3h-1.6v1.6zm-2.7 5.8c-1.5 0-2.4-1.2-2.4-2.7 0-1.6.9-2.7 2.4-2.7 1.5 0 2.4 1.2 2.4 2.7 0 1.5-.9 2.7-2.4 2.7zm6.7-5.5h-2.1V7.3h-1.6V15h3.7c1.3 0 2.3-.9 2.3-2.2 0-1.4-1-2.2-2.3-2.2v-.1zm0 3.2h-2.1v-2h2.1c.5 0 .9.3.9.9s-.4 1.1-.9 1.1z"/>
      </svg>
    ),
  },
  adobe: {
    name: 'Adobe',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#FA0F00" aria-label="Adobe">
        <path d="M13.96 3H23v18l-9.04-18zM0 3h9.04L0 21V3zm10.23 9.69l3.05 7.31h-2.52l-1.43-3.61h-2.88l2.02-4.95 1.76 1.25z"/>
      </svg>
    ),
  },
  salesforce: {
    name: 'Salesforce',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#00A1E0" aria-label="Salesforce">
        <path d="M10 5.4c1.2-1.3 2.9-2.1 4.7-2.1 2.8 0 5.2 1.8 6 4.3.9.4 1.6 1.1 2.1 1.9.9 1.4 1.2 3.1.9 4.7-.4 2-1.7 3.7-3.5 4.5-.7.3-1.5.5-2.3.5H5.8c-1.5 0-2.9-.6-4-1.7C.7 16.4.1 15 0 13.5c-.1-1.5.4-3 1.4-4.1.9-1.1 2.3-1.8 3.7-1.9.3-.9.9-1.8 1.6-2.5C7.9 4.1 9.4 3.7 11 4.2c-.4.4-.7.8-1 1.2z"/>
      </svg>
    ),
  },
  google: {
    name: 'Google',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-label="Google">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.13C3.26 21.36 7.35 24 12 24z" />
        <path fill="#FBBC05" d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.25C.45 8.15 0 9.99 0 12s.45 3.85 1.25 5.43l4.03-3.14z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.57l4.03 3.14c.95-2.83 3.6-4.96 6.72-4.96z" />
      </svg>
    ),
  },
  amazon: {
    name: 'Amazon',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-label="Amazon">
        <path fill="#232F3E" d="M13.94 13.57c-1.1.96-2.54 1.48-4.04 1.48-3.08 0-5.17-2.02-5.17-5.02 0-3.1 2.18-5.12 5.37-5.12 2.8 0 4.6 1.6 4.86 3.9h-2.1c-.2-1.3-1.2-2.1-2.76-2.1-1.88 0-3.16 1.34-3.16 3.32 0 1.95 1.25 3.25 3.06 3.25 1.15 0 2.22-.5 2.97-1.44l1.06 1.73z"/>
        <path fill="#FF9900" d="M18.8 17.1C13.5 21 6.5 20.3 2 17.2c-.3-.2 0-.6.3-.4 4.3 2.5 11 3.1 16 .8.4-.2.8.2.5.5z"/>
        <path fill="#FF9900" d="M19.9 15.6c-.3-.4-1.9-.2-2.8-.1-.2 0-.3-.2-.1-.3 1.1-.9 3.1-1.1 3.4-.7.4.4-.1 2.3-1.1 3.3-.2.2-.3.1-.2-.1.6-.7.9-1.7.8-2.1z"/>
      </svg>
    ),
  },
  microsoft: {
    name: 'Microsoft',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" aria-label="Microsoft">
        <rect x="1" y="1" width="9" height="9" fill="#F25022" rx="0.5" />
        <rect x="11" y="1" width="9" height="9" fill="#7FBA00" rx="0.5" />
        <rect x="1" y="11" width="9" height="9" fill="#00A4EF" rx="0.5" />
        <rect x="11" y="11" width="9" height="9" fill="#FFB900" rx="0.5" />
      </svg>
    ),
  },
  meta: {
    name: 'Meta',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#0668E1" aria-label="Meta">
        <path d="M12 15.5c-1.5 2.1-3.3 3.5-5.3 3.5C3.4 19 1 16.2 1 12.8 1 9.4 3.4 6.5 6.7 6.5c2.1 0 3.9 1.4 5.3 3.5 1.4-2.1 3.2-3.5 5.3-3.5 3.3 0 5.7 2.9 5.7 6.3 0 3.4-2.4 6.2-5.7 6.2-2 0-3.8-1.4-5.3-3.5zm0-2.3c1.3-2 2.6-3.4 4.5-3.4 2 0 3.4 1.7 3.4 3.9 0 2.2-1.4 3.9-3.4 3.9-1.9 0-3.2-1.4-4.5-3.4zm-1.8 0C8.9 15.2 7.6 16.6 5.7 16.6c-2 0-3.4-1.7-3.4-3.9 0-2.2 1.4-3.9 3.4-3.9 1.9 0 3.2 1.4 4.5 3.4z" />
      </svg>
    ),
  },
  nvidia: {
    name: 'NVIDIA',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#76B900" aria-label="NVIDIA">
        <path d="M8.9 7.8c-.8.2-1.5.5-2.2.9C4.8 9.9 3.5 12 3.5 14.3c0 3.5 2.8 6.4 6.3 6.4 3.4 0 6.1-2.6 6.3-5.9h-2.1c-.2 2.2-2 3.9-4.2 3.9-2.4 0-4.3-1.9-4.3-4.3 0-1.7 1-3.2 2.5-3.9.7-.3 1.4-.5 2.2-.5v-2.2zm4.3 0v2.2c1.7.3 3 1.8 3 3.6 0 2-1.6 3.6-3.6 3.6-.5 0-1-.1-1.4-.3v2.2c.5.1 1 .2 1.4.2 3.2 0 5.8-2.6 5.8-5.7 0-2.8-2-5.2-4.7-5.6h-.5zm-4.3-4.6c-1.7.2-3.3.8-4.7 1.8C1.5 6.8 0 9.8 0 13.1c0 5.4 4.4 9.9 9.9 9.9 4.9 0 9-3.6 9.7-8.3h-2.2c-.7 3.6-3.8 6.3-7.5 6.3-4.3 0-7.8-3.4-7.8-7.8 0-3 1.7-5.6 4.2-6.8 1-.5 2.2-.9 3.6-.9V3.2z" />
      </svg>
    ),
  },
  apple: {
    name: 'Apple',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#1E293B" aria-label="Apple">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.74 1.03-1.76.92-2.79-.89.04-1.98.6-2.61 1.34-.56.64-1.04 1.68-.91 2.69 1 .08 2-.51 2.6-1.24z"/>
      </svg>
    ),
  },
  infosys: {
    name: 'Infosys',
    logo: (
      <span className="text-[#007CC3] font-bold text-xs tracking-tight shrink-0">Infosys</span>
    ),
  },
  netflix: {
    name: 'Netflix',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#E50914" aria-label="Netflix">
        <path d="M4 0h3.5v19.5L16.5 0H20v24h-3.5V4.5L7.5 24H4V0z"/>
      </svg>
    ),
  },
  spotify: {
    name: 'Spotify',
    logo: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="#1DB954" aria-label="Spotify">
        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.498 17.304c-.216.353-.674.468-1.026.253-2.812-1.718-6.351-2.106-10.521-1.155-.403.092-.806-.159-.898-.563-.092-.403.159-.806.563-.898 4.564-1.043 8.483-.598 11.629 1.337.353.216.468.674.253 1.026zm1.468-3.262c-.272.443-.852.584-1.295.312-3.218-1.978-8.125-2.55-11.932-1.393-.499.151-1.031-.133-1.183-.632-.151-.499.133-1.031.632-1.183 4.354-1.321 9.761-.676 13.466 1.601.443.272.584.852.312 1.295zm.126-3.41c-3.858-2.291-10.227-2.502-13.896-1.388-.591.18-1.222-.158-1.401-.749-.18-.591.158-1.222.749-1.401 4.225-1.282 11.261-1.038 15.698 1.595.531.315.707 1.004.392 1.535-.315.531-1.004.707-1.535.392z"/>
      </svg>
    ),
  },
};

export const DEFAULT_SOCIAL_PROOF: SocialProofData = {
  rating: '4.7',
  ratingMax: '/5',
  starCount: 5,
  reviewCountText: 'From 10,000+ reviews',
  alumniText: 'Alumni hired at Google, Amazon, Microsoft & Infosys',
  avatarBadgeText: '+10k',
  avatars: [
    '/student-woman.jpg',
    '/student-man.jpg',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop',
  ],
  partnerLabel: 'HIRING PARTNERS:',
  partners: [
    { id: 'p-microsoft', name: 'Microsoft', presetKey: 'microsoft' },
    { id: 'p-meta', name: 'Meta', presetKey: 'meta' },
    { id: 'p-nvidia', name: 'NVIDIA', presetKey: 'nvidia' },
    { id: 'p-apple', name: 'Apple', presetKey: 'apple' },
    { id: 'p-infosys', name: 'Infosys', presetKey: 'infosys' },
    { id: 'p-google', name: 'Google', presetKey: 'google' },
    { id: 'p-amazon', name: 'Amazon', presetKey: 'amazon' },
  ],
};

const STORAGE_KEY = 'ingage_social_proof_data_v1';
const UPDATE_EVENT_NAME = 'ingage_social_proof_updated';

/**
 * Read cached or local social proof data
 */
export function getLocalSocialProof(): SocialProofData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.rating && Array.isArray(parsed.partners)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SOCIAL_PROOF;
}

/**
 * Fetch from API with local fallback
 */
export async function getSocialProof(): Promise<SocialProofData> {
  const local = getLocalSocialProof();
  return dedupedFetch('social-proof', async () => {
    try {
      const res = await axios.get(`${API_BASE}/social-proof`);
      if (res.data?.success && res.data?.data) {
        const serverData = res.data.data;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serverData));
        return serverData;
      }
    } catch {
      // API not reachable or running standalone - use local cache
    }
    return local;
  });
}

/**
 * Save updated social proof data (admin only)
 */
export async function saveSocialProof(data: SocialProofData): Promise<boolean> {
  invalidateRequestCache('social-proof');
  // Always update localStorage first for instant responsiveness
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT_NAME, { detail: data }));
  } catch (err) {
    console.error('Failed to save social proof locally', err);
  }

  // Then synchronize with backend
  try {
    const token = localStorage.getItem('ingage_token');
    await axios.put(`${API_BASE}/admin/social-proof`, data, {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
    return true;
  } catch {
    // Even if backend fails, local changes are active
    return true;
  }
}

/**
 * Subscribe to live changes
 */
export function onSocialProofUpdated(callback: (data: SocialProofData) => void): () => void {
  const handler = (e: any) => {
    callback(e.detail || getLocalSocialProof());
  };
  window.addEventListener(UPDATE_EVENT_NAME, handler);
  return () => window.removeEventListener(UPDATE_EVENT_NAME, handler);
}

/**
 * Upload an avatar or logo image from user's device
 * First attempts server upload to /api/upload/image and /api/upload.
 * If server is unreachable or offline, safely falls back to a base64 Data URL
 * so that the user is NEVER blocked from updating avatars or logos.
 */
export async function uploadSocialProofImage(file: File): Promise<string> {
  const dataUrlPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });

  try {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', 'ingage_lms/avatars');

    const token = localStorage.getItem('ingage_token');
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await axios.post(`${API_BASE}/upload/image`, formData, { headers });
    if (res.data?.success && (res.data?.url || res.data?.secure_url)) {
      return res.data.secure_url || res.data.url;
    }
  } catch (err1) {
    try {
      const fallbackData = new FormData();
      fallbackData.append('file', file);
      fallbackData.append('folder', 'ingage_lms/avatars');
      const token = localStorage.getItem('ingage_token');
      const headers: Record<string, string> = {
        'Content-Type': 'multipart/form-data',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await axios.post(`${API_BASE}/upload`, fallbackData, { headers });
      if (res.data?.success && (res.data?.url || res.data?.secure_url)) {
        return res.data.secure_url || res.data.url;
      }
    } catch (err2) {
      console.warn('Server upload failed, falling back to local base64 preview:', err2);
    }
  }

  const localDataUrl = await dataUrlPromise;
  if (localDataUrl) return localDataUrl;
  throw new Error('Unable to read selected image file.');
}
