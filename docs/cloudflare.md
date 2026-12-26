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
2. **Plan.** Open Workers & Pages once, which creates the account's
   `workers.dev` address (a deploy hangs without it), then Plans: start
   Workers Paid. Open R2 once and turn it on.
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
6. **Secrets.** `.env.local` holds most of them. Add what it lacks from
   Vercel > Settings > Environment Variables > Production, such as
   `RAZORPAY_WEBHOOK_SECRET`. After the first deploy (below), send them; it
   prints names only and says which are missing:

   ```bash
   bun --env-file=.env.local scripts/send-secrets.ts --apply
   ```

   Not `DATABASE_URL`: the site uses Hyperdrive. `SITE_URL` and `EMAIL_FROM`
   are not secret and are in `wrangler.jsonc`.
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

1. Deploy. The Worker takes the store's addresses as routes (`wrangler.jsonc`),
   which does nothing while their DNS records are "DNS only":

   ```bash
   bun run deploy
   ```

   It can now be tested at the real address, by sending one computer to
   Cloudflare: `curl --resolve astaadsports.com:443:<an address of
   media.astaadsports.com> https://astaadsports.com/`.
2. In Cloudflare, open the domain, then DNS > Records, and turn the two website
   records (`@` and `www`, both ending in `vercel-dns-017.com`) from DNS only to
   Proxied. That is the switch; it reaches everyone within about five minutes.
   Leave every other record as it is.
3. Then point the database's photo links at the bucket. Not before: the site on
   Vercel refuses photos from the new address, while this one takes both. Without `--apply` it only
   says what would change. Nothing changes if any file is missing, and the old
   values are saved in `backups/`.

   ```bash
   bun --env-file=.env.local scripts/switch-media-links.ts --apply
   ```
4. Check a product page, sign-in, a test-account order, an admin photo upload
   and `https://astaadsports.com/sitemap.xml`. Razorpay, WhatsApp and Google
   keep the same addresses, so nothing changes there.
5. Turn off Vercel's Git connection, so a push no longer deploys there. Keep
   the Vercel project and its Blob store for a few weeks.

Later changes: `bun run deploy`. A push to GitHub does not deploy by itself.

## Undo

Only while the Vercel site and its store are open. First run
`switch-media-links.ts --reverse --apply`, since the site on Vercel refuses
photos from the new address. It refuses if photos were added since the move,
because the old store does not have them. Then turn the two website records
back to DNS only, and put Vercel's own webhook secret back in Razorpay.

## Limits to know

- Photo resizing: 5,000 different size-and-photo pairs a month are free. The
  store needs about 2,900. Past the limit, new sizes fail until the next
  month unless Images Paid is on.
- Uploads: photos to 4 MB, videos to 100 MB (sent in 8 MB parts).
- Logs: Workers & Pages > astaad-sports > Logs.
