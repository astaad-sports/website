import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/** What the Worker is given for the request in hand (see wrangler.jsonc), or null anywhere else. */
export function cloudflare(): { env: CloudflareEnv; ctx: object } | null {
  try {
    const { env, ctx } = getCloudflareContext();
    return { env, ctx };
  } catch {
    // `next dev`, `next build` and tests: there is no Worker.
    return null;
  }
}
