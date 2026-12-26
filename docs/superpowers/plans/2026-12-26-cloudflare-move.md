# Cloudflare move: implementation plan

**Goal:** the store runs on Cloudflare Workers with its files in R2, and nothing live changes until the owner says so.
**Spec:** `docs/superpowers/specs/2026-12-26-cloudflare-move-design.md`
**Stack:** Next.js 16.5.3, `@opennextjs/cloudflare` 1.21, wrangler 4, pg, R2, Hyperdrive, Images.

## Constraints

- Next.js >= 16.5.2 (the adapter's floor). `next dev` keeps working with no Cloudflare account.
- Never write to the live database, Blob or Cloudflare from this branch's tests.
- Hyperdrive query caching stays off.

## Review focus

1. A pool shared between requests: Workers forbid it. One pool per request, tested with concurrent requests.
2. A video part that is out of range, oversized or not a video: refused, admin only.
3. A copy that stops halfway: running it again finishes it, and links are never changed for a file not in R2.
4. A preview deploy: no analytics, not indexed, no emails from the daily jobs.
5. A bat photo with wide transparent margins: the share picture still fills the frame.

## Tasks

- [x] **1. Runtime.** Upgrade Next; add `wrangler.jsonc`, `open-next.config.ts`, `worker/index.ts`, `src/lib/cloudflare.ts`
  (`cloudflareEnv(): CloudflareEnv | null`), `public/_headers`. Tests: `www.` redirect and cron-to-path mapping.
- [x] **2. Environment.** `isLiveSite` and `robotsRules` read `DEPLOY_ENV`, then `VERCEL_ENV`. Tests: preview is off.
- [x] **3. Storage.** `src/lib/media.ts` (`MEDIA_ORIGIN`, `mediaUrl(key)`, `mediaKey(url)`); `storage()` answers
  `"r2" | "local" | null`; video upload in parts. Tests: key mapping, part rules.
- [x] **4. Database.** `getDb()` keyed on the request's context.
- [x] **5. Share pictures.** `shareImage` without sharp. Tests: bounds and placement maths.
- [x] **6. Scripts.** `scripts/copy-to-r2.ts` and `scripts/switch-media-links.ts` (dry run by default, `--apply`,
  `--reverse`). Tests against a local database.
- [x] **7. Verify** in workerd: every public page, sign-in, admin upload, order, webhook, daily jobs, old redirects.
