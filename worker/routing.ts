// What the Worker decides before Next sees a request. Pure, for the tests.

/** The daily jobs, by the cron line in wrangler.jsonc that starts them (UTC). */
export const DAILY_JOBS: Record<string, string[]> = {
  "30 3 * * *": ["/api/cron/unpaid-orders", "/api/cron/stale-shipments"],
  "30 4 * * *": ["/api/cron/cart-reminders"],
};

type Env = { SITE_URL?: string; DEPLOY_ENV?: string };

/**
 * The address a request belongs at, when it isn't the one it came to: www.
 * goes to the bare domain, and on the live site the Worker's own workers.dev
 * address goes to the domain, so search engines only ever see one store.
 */
export function canonicalRedirect(address: string, env: Env): string | null {
  const url = new URL(address);
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice("www.".length);
    url.protocol = "https:";
    return url.href;
  }
  if (url.hostname.endsWith(".workers.dev") && env.DEPLOY_ENV === "production" && env.SITE_URL) {
    // Only the host changes: read as an address of its own, a path like "//other.example" would lead there.
    const site = new URL(env.SITE_URL);
    url.protocol = site.protocol;
    url.host = site.host;
    return url.href;
  }
  return null;
}

/**
 * What a resized photo is kept under in Cloudflare's cache, or null for any
 * other request. The image optimiser answers WebP to a browser that takes it
 * and the original format to one that doesn't, so the two are kept apart.
 */
export function imageCacheKey(method: string, address: string, accept: string | null): string | null {
  const url = new URL(address);
  if (method !== "GET" || url.pathname !== "/_next/image") return null;
  url.searchParams.set("webp", accept?.includes("image/webp") ? "1" : "0");
  return url.href;
}

/** The jobs to run for a cron line: none on a preview deploy, which shares the live database. */
export function jobsFor(cron: string, env: Env): string[] {
  return env.DEPLOY_ENV === "production" ? (DAILY_JOBS[cron] ?? []) : [];
}
