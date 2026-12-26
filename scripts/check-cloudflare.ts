/**
 * Refuses a deploy until wrangler.jsonc names the store's own Cloudflare
 * account and its Hyperdrive config. Without account_id, wrangler would use
 * whichever account this computer is signed in to.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const config = readFileSync(fileURLToPath(new URL("../wrangler.jsonc", import.meta.url)), "utf8");
const missing = [
  /"account_id":\s*"[0-9a-f]{32}"/.test(config) ? null : "account_id (Cloudflare dashboard > Workers & Pages > Account ID)",
  /"HYPERDRIVE",\s*"id":\s*"[0-9a-f]{32}"/.test(config) ? null : "the HYPERDRIVE id (see docs/cloudflare.md)",
].filter(Boolean);

if (missing.length) {
  console.error(`Not deployed. Fill these in wrangler.jsonc first:\n  - ${missing.join("\n  - ")}`);
  process.exit(1);
}
