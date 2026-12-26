# Running the store on Cloudflare

The site is a Cloudflare Worker (built with OpenNext), its photos and videos
are in an R2 bucket, and the database stays on Neon, reached through
Hyperdrive. Settings are in [`wrangler.jsonc`](../wrangler.jsonc).

It needs the **Workers Paid** plan ($5 a month), on the store's own Cloudflare
account: the one that holds the domain `astaadsports.com`.

## Set up, once

1. **DNS.** In Cloudflare, open the domain, then DNS > Records > Import and
   Export, and import [`cloudflare-dns.txt`](cloudflare-dns.txt) with "Proxy
   imported DNS records" off. It holds the order-email records (Resend), the
   Google verification, and two records that point the site at Vercel.
2. **Plan.** Workers & Pages > Plans: start Workers Paid. Open R2 once and
   turn it on.
3. **Sign in on this computer**, and check it names the store's account:

   ```bash
   bunx wrangler login
   ```

   ```bash
   bunx wrangler whoami
   ```

   Put that Account ID in `account_id` in `wrangler.jsonc`.
4. **Buckets.** The first is public, the second is the site's private cache.

   ```bash
   bunx wrangler r2 bucket create astaad-media --location apac
   ```

   ```bash
   bunx wrangler r2 bucket create astaad-next-cache --location apac
   ```

   Then in the dashboard, R2 > astaad-media > Settings > Custom Domains, add
   `media.astaadsports.com`.
5. **Database.** This reads the direct (not pooled) Neon address from
   `.env.local`. Caching must stay off, or stock and prices go stale.

   ```bash
   bunx wrangler hyperdrive create astaad-neon --caching-disabled --connection-string "$(bun --env-file=.env.local -e 'console.log(process.env.DATABASE_URL_UNPOOLED)')"
   ```

   Put the id it prints in `HYPERDRIVE` in `wrangler.jsonc`.
6. **Secrets.** Make a file `.dev.vars.live` (git ignores it) with one
   `NAME="value"` a line, using the values in Vercel > Settings > Environment
   Variables > Production, not the test ones in `.env.local`:

   - `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`,
     `RAZORPAY_TEST_KEY_ID`, `RAZORPAY_TEST_KEY_SECRET`
   - `ADMIN_EMAILS`, `TEST_ACCOUNT_EMAILS`
   - `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`
   - if set: `INSTAGRAM_ACCESS_TOKEN`, `GOOGLE_SITE_VERIFICATION`,
     `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `ADMIN_WHATSAPP_NUMBERS`

   Not `DATABASE_URL`: the site uses Hyperdrive. After the first deploy
   (below), send them and delete the file:

   ```bash
   bunx wrangler secret bulk .dev.vars.live
   ```
7. **Public values.** `NEXT_PUBLIC_…` values are built into the pages on this
   computer, so `.env.local` must have the live ones: the Firebase web config
   and, if WhatsApp is on, `NEXT_PUBLIC_META_APP_ID`,
   `NEXT_PUBLIC_WHATSAPP_SIGNUP_CONFIG_ID` and `NEXT_PUBLIC_WHATSAPP_NUMBER`.

## Move the photos

The old store must be open: while Vercel says "Your store is blocked", every
file is refused. Each file is read back from the bucket and compared, and the
script can be run again to finish a copy that stopped.

```bash
bun --env-file=.env.local scripts/copy-to-r2.ts --apply
```

Then point the site's own photos at the bucket, and commit the change:

```bash
bun scripts/switch-media-links.ts --site-images --apply
```

## Go live

1. Deploy to the temporary `workers.dev` address and look around. Analytics,
   search engines and the daily jobs are off there. It uses the live database,
   so an order placed there is a real one.

   ```bash
   bun run deploy:preview
   ```

   To sign in there, add the address under Firebase > Authentication >
   Settings > Authorized domains.
2. Point the database's photo links at the bucket. Without `--apply` it only
   says what would change. Nothing changes if any file is missing, and the old
   values are saved in `backups/`.

   ```bash
   bun --env-file=.env.local scripts/switch-media-links.ts --apply
   ```
3. In Cloudflare's DNS, delete the two website records (`@` and `www`, both
   ending in `vercel-dns-017.com`). Uncomment `routes` in `wrangler.jsonc`
   and add a comma after the `observability` line, then:

   ```bash
   bun run deploy
   ```
4. Check a product page, sign-in, a test-account order, an admin photo upload
   and `https://astaadsports.com/sitemap.xml`. Razorpay, WhatsApp and Google
   keep the same addresses, so nothing changes there.
5. Turn off Vercel's Git connection, so a push no longer deploys there. Keep
   the Vercel project and its Blob store for a few weeks.

Later changes: `bun run deploy`. A push to GitHub does not deploy by itself.

## Undo

Only while the Vercel site and its store are open. Remove `routes`, deploy,
and put the two website records back. Run `switch-media-links.ts --reverse
--apply`: it refuses if photos were added since the move, because the old
store does not have them.

## Limits to know

- Photo resizing: 5,000 different size-and-photo pairs a month are free. The
  store needs about 2,900. Past the limit, new sizes fail until the next
  month unless Images Paid is on.
- Uploads: photos to 4 MB, videos to 100 MB (sent in 8 MB parts).
- Logs: Workers & Pages > astaad-sports > Logs.
