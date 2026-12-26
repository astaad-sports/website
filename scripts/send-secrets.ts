/**
 * Sends the site's secret settings from .env.local to the Worker, through
 * wrangler. Only names are ever printed.
 *
 *   bun --env-file=.env.local scripts/send-secrets.ts            which would go
 *   bun --env-file=.env.local scripts/send-secrets.ts --apply    send them
 *
 * A setting missing here is left as it is on the Worker. CRON_SECRET only has
 * to match itself (the Worker calls its own daily jobs), so one is made up
 * when it is missing and the Worker has none.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const NEEDED = [
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "RAZORPAY_TEST_KEY_ID",
  "RAZORPAY_TEST_KEY_SECRET",
  "ADMIN_EMAILS",
  "TEST_ACCOUNT_EMAILS",
  "RESEND_API_KEY",
  "CRON_SECRET",
];
const OPTIONAL = [
  "INSTAGRAM_ACCESS_TOKEN",
  "GOOGLE_SITE_VERIFICATION",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_VERIFY_TOKEN",
  "ADMIN_WHATSAPP_NUMBERS",
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_BUSINESS_ACCOUNT_ID",
];

const wrangler = (args: string[], input?: string) =>
  spawnSync("node_modules/.bin/wrangler", args, { input, encoding: "utf8", env: { ...process.env, WRANGLER_HIDE_BANNER: "true" } });

const listed = wrangler(["secret", "list", "--format", "json"]);
const onWorker = new Set(
  listed.status === 0 ? (JSON.parse(listed.stdout.slice(listed.stdout.indexOf("["))) as { name: string }[]).map(({ name }) => name) : []
);

const secrets: Record<string, string> = {};
for (const name of [...NEEDED, ...OPTIONAL]) if (process.env[name]?.trim()) secrets[name] = process.env[name];
if (!secrets.CRON_SECRET && !onWorker.has("CRON_SECRET")) secrets.CRON_SECRET = randomBytes(32).toString("hex");

const missing = NEEDED.filter((name) => !secrets[name] && !onWorker.has(name));
console.log(`To send: ${Object.keys(secrets).join(", ")}.`);
if (missing.length) console.log(`Not in .env.local, nor on the Worker: ${missing.join(", ")}.`);

if (!process.argv.includes("--apply")) {
  console.log("Nothing sent. Add --apply to send them.");
} else {
  const sent = wrangler(["secret", "bulk"], JSON.stringify(secrets));
  if (sent.status !== 0) {
    console.error(`Not sent:\n${sent.stderr || sent.stdout}`);
    process.exit(1);
  }
  console.log("Sent.");
}
