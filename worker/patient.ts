import type { IncrementalCache, NextModeTagCache } from "@opennextjs/aws/types/overrides.js";

/**
 * How long a page waits for the cache before it does without. Storage answers
 * in well under half a second; on the first evening here a few reads never
 * did, and their pages hung for up to 30 seconds.
 */
const PATIENCE_MS = 2_500;

/** What `work` gives, or `otherwise` once `ms` have passed. */
async function within<T>(what: string, work: Promise<T>, otherwise: T, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`${what} took over ${ms} ms: going on without it`);
      resolve(otherwise);
    }, ms);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** The data cache, where a read that is stuck counts as nothing kept, so the page reads the database. */
export function patientCache(store: IncrementalCache, ms = PATIENCE_MS): IncrementalCache {
  return {
    name: store.name,
    get: (key, type) => within("Reading the cache", store.get(key, type), null, ms),
    set: (key, value, type) => store.set(key, value, type),
    delete: (key) => store.delete(key),
  };
}

/**
 * The record of what an admin change has cleared. When it is stuck, what is
 * kept counts as cleared: a slower page, never an old price.
 */
export function patientTags(tags: NextModeTagCache, ms = PATIENCE_MS): NextModeTagCache {
  return {
    mode: tags.mode,
    name: tags.name,
    getLastRevalidated: (names) => within("Reading the cleared tags", tags.getLastRevalidated(names), Date.now(), ms),
    hasBeenRevalidated: (names, since) =>
      within("Reading the cleared tags", tags.hasBeenRevalidated(names, since), true, ms),
    isStale: async (names, since) =>
      tags.isStale ? within("Reading the stale tags", tags.isStale(names, since), false, ms) : false,
    writeTags: (names) => tags.writeTags(names),
  };
}
