# Move the store from Vercel to Cloudflare

**Why:** the owner wants the site and its photo storage on Cloudflare. They chose the Workers Paid plan ($5 a month) on
2026-12-26, after pages measured 7 to 19 ms of CPU against the free plan's 10 ms limit.

**Must hold:** checkout, sign-in, webhooks, emails and admin work as before; no photo or video is lost; the live site
keeps running on Vercel until the owner approves the switch; every step can be undone.

**Not doing:** no redesign, no database move, no deleting of the old Blob files.

## Approaches considered

- **Host:** OpenNext (chosen) runs the output of `next build` and supports every Next.js 16 feature used here. vinext is
  Cloudflare's default for new apps, but calls itself not battle-tested, which is wrong for a shop taking payments.
- **Database:** Neon through Hyperdrive (chosen). D1 is SQLite: no Postgres import and no interactive transactions, and
  the store has 22 of those and 7 row locks. PlanetScale through Cloudflare is another company's Postgres at its own price.
- **Photos:** R2 on `media.astaadsports.com` (chosen). `r2.dev` addresses are rate-limited and meant for testing.

## Design

- **Runtime:** a Worker placed near the database (`aws:ap-southeast-1`), with `worker/index.ts` as its entry: it serves
  the site, sends `www.` to the bare domain, and runs the three daily jobs.
- **Database:** one pg pool per request, through the `HYPERDRIVE` binding with query caching off (stock and sessions must
  be fresh). Without the binding (local development, scripts, Vercel) it uses `DATABASE_URL` as today.
- **Cache:** Next's data cache in a private R2 bucket, with Durable Objects for tags and the revalidation queue.
- **Uploads:** photos go through the `MEDIA` R2 binding. Videos are sent in 8 MB parts through the admin route, so no
  storage keys exist and no request is large. Local development still uses `.uploads/`.
- **Links:** files keep their path, so `products/x.webp` has the same key in R2. Both hosts are allowed for images until
  the old store is retired.
- **Images:** `next/image` through the `IMAGES` binding. sharp cannot run on Workers, so share pictures are drawn with
  our own pixel code (`src/lib/seo/pixels.ts`) and the Images binding, from the same photo, keeping the slanted bat on the light plate, 1200x630 JPEG.
- **Test deploys:** `DEPLOY_ENV=preview` keeps analytics, search engines and the daily jobs off.

## Switching over (each step needs the owner)

1. Subscribe to Workers Paid; create the buckets and the Hyperdrive config; set the secrets.
2. Copy the files to R2 and verify each one. Add the domain to Cloudflare with DNS still pointing at Vercel.
3. Connect `media.astaadsports.com`; deploy as a preview and test.
4. Point the domain at the Worker, then update the links in the database (a backup is written first).
5. To undo: restore the links with the same script, and point the domain back at Vercel.
