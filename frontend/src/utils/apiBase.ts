/**
 * Normalizes VITE_API_BASE_URL so values like:
 * - "https://example.vercel.app"
 * - "https://example.vercel.app/"
 * - "https://example.vercel.app/api/"
 * all resolve cleanly to "https://example.vercel.app/api".
 */
export function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').trim();
  const stripped = raw.replace(/\/+$/, '');
  if (!stripped) return '/api';
  if (stripped.endsWith('/api')) return stripped;
  return `${stripped}/api`;
}

export const API_BASE_URL = getApiBaseUrl();
