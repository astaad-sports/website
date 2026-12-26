/**
 * Refuses a deploy until wrangler.jsonc names the store's own Cloudflare
 * account and its Hyperdrive config, and the values built into the pages are
 * set. Without account_id, wrangler would use whichever account this computer
 * is signed in to; without the Firebase values, nobody could sign in.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const config = readFileSync(fileURLToPath(new URL("../wrangler.jsonc", import.meta.url)), "utf8");
const missing = [
  /"account_id":\s*"[0-9a-f]{32}"/.test(config) ? null : "account_id in wrangler.jsonc (Cloudflare dashboard > Workers & Pages > Account ID)",
  /"HYPERDRIVE",\s*"id":\s*"[0-9a-f]{32}"/.test(config) ? null : "the HYPERDRIVE id in wrangler.jsonc",
  // Bun reads .env.local, as the build does.
  ...["API_KEY", "AUTH_DOMAIN", "PROJECT_ID"]
    .map((name) => `NEXT_PUBLIC_FIREBASE_${name}`)
    .map((name) => (process.env[name] ? null : `${name} (.env.local)`)),
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST ? "take NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST out of .env.local" : null,
].filter(Boolean);

if (missing.length) {
  console.error(`Not deployed. Set these first (docs/cloudflare.md):\n  - ${missing.join("\n  - ")}`);
  process.exit(1);
}
