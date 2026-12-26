/**
 * Run after `opennextjs-cloudflare build`: takes out of the Worker what the
 * computer that built it put in.
 *
 * - Everything in .env.local, which is written in as defaults. On the live
 *   site a secret that was never set would quietly be this computer's, test
 *   keys included. Only the public values stay (they are in the pages
 *   anyway); the rest are the Worker's own secrets.
 * - The data cached while building: the products as this computer saw them,
 *   or the sample ones without a database. The site reads its own instead.
 */
import { rmSync, writeFileSync } from "node:fs";

const built = `${process.cwd()}/.open-next`;

const file = `${built}/cloudflare/next-env.mjs`;
const values = (await import(file)) as Record<string, Record<string, string>>;
const kept = Object.entries(values).map(([mode, entries]) => {
  const open = Object.entries(entries).filter(([name]) => name.startsWith("NEXT_PUBLIC_"));
  return `export const ${mode} = ${JSON.stringify(Object.fromEntries(open))};`;
});
writeFileSync(file, `${kept.join("\n")}\n`);

rmSync(`${built}/cache/__fetch`, { recursive: true, force: true });
