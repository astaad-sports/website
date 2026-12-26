import type { CacheStorage as WorkerCaches, ExecutionContext, ScheduledController } from "@cloudflare/workers-types";

import site from "../.open-next/worker.js";

import { canonicalRedirect, imageCacheKey, jobsFor } from "./routing";

export { DOQueueHandler, DOShardedTagCache } from "../.open-next/worker.js";

/**
 * The Worker's entry (wrangler.jsonc): the site as OpenNext builds it, plus
 * the www. redirect, a cache for resized photos and the daily jobs, all of
 * which Vercel used to do.
 */
const worker = {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const address = canonicalRedirect(request.url, env);
    if (address) return Response.redirect(address, 308);

    const key = imageCacheKey(request.method, request.url, request.headers.get("accept"));
    if (!key) return site.fetch(request, env, ctx);
    const cache = (caches as unknown as WorkerCaches).default;
    const kept = await cache.match(key);
    if (kept) return kept as unknown as Response;
    const response: Response = await site.fetch(request, env, ctx);
    // Only a photo whose address never changes its contents is marked immutable.
    if (response.ok && response.headers.get("cache-control")?.includes("immutable")) {
      ctx.waitUntil(cache.put(key, response.clone() as never));
    }
    return response;
  },

  /** Each job is a route of the site, called with CRON_SECRET. One failing doesn't stop the others. */
  async scheduled(event: ScheduledController, env: CloudflareEnv, ctx: ExecutionContext): Promise<void> {
    const failed: string[] = [];
    for (const path of jobsFor(event.cron, env)) {
      try {
        const request = new Request(new URL(path, env.SITE_URL), {
          headers: { authorization: `Bearer ${env.CRON_SECRET?.trim() ?? ""}` },
        });
        const response: Response = await site.fetch(request, env, ctx);
        const body = await response.text();
        console.log(`${path}: ${response.status} ${body.slice(0, 500)}`);
        if (!response.ok) failed.push(path);
      } catch (error) {
        console.error(`${path} failed`, error);
        failed.push(path);
      }
    }
    // Shows the run as failed in Cloudflare's cron log.
    if (failed.length) throw new Error(`Daily jobs failed: ${failed.join(", ")}`);
  },
};

export default worker;
