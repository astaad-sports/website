/**
 * Run after `opennextjs-cloudflare build`, which writes everything in
 * .env.local into the Worker as defaults. On the live site a secret that was
 * never set would then quietly be this computer's, test keys included. Only
 * the public values stay (they are in the pages anyway); the rest are the
 * Worker's own secrets.
 */
import { writeFileSync } from "node:fs";

const file = `${process.cwd()}/.open-next/cloudflare/next-env.mjs`;
const values = (await import(file)) as Record<string, Record<string, string>>;
const kept = Object.entries(values).map(([mode, entries]) => {
  const open = Object.entries(entries).filter(([name]) => name.startsWith("NEXT_PUBLIC_"));
  return `export const ${mode} = ${JSON.stringify(Object.fromEntries(open))};`;
});
writeFileSync(file, `${kept.join("\n")}\n`);
