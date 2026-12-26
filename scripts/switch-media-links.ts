/**
 * Points the database's links to photos and videos at the R2 bucket's address
 * instead of the old Vercel Blob store's. Run once the domain is on
 * Cloudflare: the old site on Vercel does not show photos from the new address.
 *
 *   bun --env-file=.env.local scripts/switch-media-links.ts              what would change
 *   bun --env-file=.env.local scripts/switch-media-links.ts --apply      change it
 *   … --reverse --apply                                                  back to the old store
 *   bun scripts/switch-media-links.ts --site-images [--reverse] --apply  the site's own photos
 *                                                                        (src/lib/site-images.json)
 *
 * Every file is first checked to be served at its new address; if any is
 * missing, nothing is changed. The old values are saved to a file, and all
 * the changes are made together or not at all.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { Client } from "pg";

import { MEDIA_ORIGIN, OLD_MEDIA_ORIGIN } from "../src/lib/media";

const flags = new Set(process.argv.slice(2));
const apply = flags.has("--apply");
const [from, to] = flags.has("--reverse") ? [MEDIA_ORIGIN, OLD_MEDIA_ORIGIN] : [OLD_MEDIA_ORIGIN, MEDIA_ORIGIN];

const linksIn = (text: string) => text.match(new RegExp(`${from.replaceAll(".", "\\.")}/[^"\\s\\\\]+`, "g")) ?? [];

/** The files that don't answer at the new address. */
async function missing(links: Iterable<string>): Promise<string[]> {
  if (flags.has("--skip-check")) return [];
  const waiting = [...new Set(links)].map((link) => link.replace(from, to));
  const bad: string[] = [];
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      for (let url = waiting.shift(); url; url = waiting.shift()) {
        const ok = await fetch(url, { method: "HEAD" }).then((response) => response.ok, () => false);
        if (!ok) bad.push(url);
      }
    })
  );
  return bad;
}

function stopIfMissing(bad: string[]) {
  if (!bad.length) return;
  console.error(`Nothing changed: ${bad.length} files are not at the new address yet:\n  ${bad.slice(0, 20).join("\n  ")}`);
  process.exit(1);
}

if (flags.has("--site-images")) {
  const file = "src/lib/site-images.json";
  const text = readFileSync(file, "utf8");
  const links = linksIn(text);
  console.log(`${links.length} links in ${file} from ${from} to ${to}.`);
  stopIfMissing(await missing(links));
  if (apply) writeFileSync(file, text.replaceAll(`${from}/`, `${to}/`));
  console.log(apply ? "Changed. Commit the file and deploy." : "Nothing changed. Add --apply to change it.");
  process.exit(0);
}

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL_UNPOOLED or DATABASE_URL.");
const db = new Client({ connectionString });
await db.connect();
console.log(`Database: ${new URL(connectionString).hostname}. Links from ${from} to ${to}.`);

// Every column that can hold text, so no table is forgotten.
const { rows: columns } = await db.query<{ table: string; column: string; type: string }>(
  `select c.table_name as table, c.column_name as column, c.udt_name as type
     from information_schema.columns c
     join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.udt_name in ('text', 'varchar', 'json', 'jsonb')
    order by 1, 2`
);

type Change = { table: string; column: string; type: string; rows: { at: string; old: string }[] };
const name = (word: string) => `"${word.replaceAll('"', '""')}"`;
let status = 0;
try {
  await db.query("begin");
  const changes: Change[] = [];
  for (const { table, column, type } of columns) {
    // Locked until the end, so nothing an order or the admin writes meanwhile is lost.
    const { rows } = await db.query<{ at: string; old: string }>(
      `select ctid::text as at, ${name(column)}::text as old from public.${name(table)}
        where strpos(${name(column)}::text, $1) > 0 ${apply ? "for update" : ""}`,
      [`${from}/`]
    );
    if (rows.length) changes.push({ table, column, type, rows });
  }
  for (const { table, column, rows } of changes) console.log(`  ${table}.${column}: ${rows.length} rows`);
  const links = changes.flatMap(({ rows }) => rows.flatMap(({ old }) => linksIn(old)));
  console.log(`${new Set(links).size} different files.`);
  const bad = await missing(links);

  if (bad.length) {
    console.error(`Nothing changed: ${bad.length} files are not at the new address yet:\n  ${bad.slice(0, 20).join("\n  ")}`);
    status = 1;
  } else if (!apply) console.log("Nothing changed. Add --apply to change them.");
  else if (changes.length) {
    mkdirSync("backups", { recursive: true });
    const backup = `backups/media-links-${new Date().toISOString().replaceAll(":", "-")}.json`;
    writeFileSync(backup, JSON.stringify(changes));
    for (const { table, column, type } of changes) {
      await db.query(
        `update public.${name(table)} set ${name(column)} = replace(${name(column)}::text, $1, $2)::${type}
          where strpos(${name(column)}::text, $1) > 0`,
        [`${from}/`, `${to}/`]
      );
    }
    await db.query("commit");
    console.log(`Changed. The old values are in ${backup}.`);
  }
} finally {
  await db.query("rollback");
  await db.end();
}
process.exit(status);
