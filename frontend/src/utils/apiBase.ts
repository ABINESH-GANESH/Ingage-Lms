/**
 * Normalizes VITE_API_BASE_URL so values like:
 * - "https://example.vercel.app"
 * - "https://example.vercel.app/"
 * - "https://example.vercel.app/api/"
 * all resolve cleanly to "https://example.vercel.app/api".
 *
 * When VITE_API_BASE_URL is omitted in production builds (Vercel),
 * defaults to same-origin "/api" (proxied via frontend/vercel.json).
 */
export function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (raw) {
    const stripped = raw.replace(/\/+$/, '');
    if (!stripped) return '/api';
    if (stripped.endsWith('/api')) return stripped;
    return `${stripped}/api`;
  }
  if (import.meta.env.PROD) {
    return '/api';
  }
  return 'http://localhost:5000/api';
}

export const API_BASE_URL = getApiBaseUrl();
