interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function invalidateRequestCache(prefix?: string): void {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

export async function dedupedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = 15000
): Promise<T> {
  const now = Date.now();
  const cached = responseCache.get(key) as CacheEntry<T> | undefined;
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = fetcher()
    .then((data) => {
      if (ttlMs > 0) {
        responseCache.set(key, { data, expiresAt: Date.now() + ttlMs });
      }
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}

// Clear cached catalog responses whenever admin edits publish/sync events
if (typeof window !== 'undefined') {
  const invalidateCatalog = () => invalidateRequestCache();
  window.addEventListener('ingage_career_sync', invalidateCatalog);
  window.addEventListener('ingage_curriculum_sync', invalidateCatalog);
  window.addEventListener('ingage_course_published', invalidateCatalog);
  window.addEventListener('ingage_curriculum_updated', invalidateCatalog);
  window.addEventListener('ingage_domain_flow_updated', () => invalidateRequestCache('domain-flow'));
  window.addEventListener('ingage_mission_section_updated', () => invalidateRequestCache('mission'));
  window.addEventListener('ingage_social_proof_updated', () => invalidateRequestCache('social-proof'));
  window.addEventListener('ingage_career_hero_updated', () => invalidateRequestCache('career-hero'));
}
