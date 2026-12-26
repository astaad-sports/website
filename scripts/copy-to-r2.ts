/**
 * Copies every file of the old Vercel Blob store to the R2 bucket, under the
 * same path, and reads each one back to check it. Nothing is ever deleted.
 * Files already there and identical are skipped, so it can be run again: after
 * a stop, or for photos added since.
 *
 *   bun --env-file=.env.local scripts/copy-to-r2.ts            what would be copied
 *   bun --env-file=.env.local scripts/copy-to-r2.ts --apply    copy and check
 *   … --apply --local                                          into `bun run preview`'s bucket
 *
 * Needs BLOB_READ_WRITE_TOKEN, and `wrangler login` to the store's own
 * Cloudflare account (the one named in wrangler.jsonc).
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { list, type ListBlobResultBlob } from "@vercel/blob";

const BUCKET = "astaad-media";
const TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  mp4: "video/mp4",
  webm: "video/webm",
};

const apply = process.argv.includes("--apply");
const where = process.argv.includes("--local") ? "--local" : "--remote";
// The local bucket is one database file, which takes one writer at a time.
const atOnce = where === "--local" ? 1 : 4;

function wrangler(...args: string[]): Promise<{ ok: boolean; output: string }> {
  return new Promise((resolve) => {
    const child = spawn("node_modules/.bin/wrangler", ["r2", "object", ...args, where]);
    let output = "";
    child.stdout.on("data", (text) => (output += text));
    child.stderr.on("data", (text) => (output += text));
    child.on("close", (code) => resolve({ ok: code === 0, output }));
  });
}

const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const files: ListBlobResultBlob[] = [];
let cursor: string | undefined;
do {
  const page = await list({ cursor, limit: 1000 });
  files.push(...page.blobs);
  cursor = page.cursor;
} while (cursor);

const megabytes = (files.reduce((sum, file) => sum + file.size, 0) / 1e6).toFixed(1);
console.log(`${files.length} files, ${megabytes} MB, in the old store.`);
const unknown = files.filter((file) => !(file.pathname.split(".").pop()!.toLowerCase() in TYPES));
if (unknown.length) {
  console.error(`Not copied, unknown type:\n  ${unknown.map((file) => file.pathname).join("\n  ")}`);
  process.exit(1);
}
if (!apply) {
  console.log(`Nothing copied. Add --apply to copy them to the bucket ${BUCKET}.`);
  process.exit(0);
}

const folder = await mkdtemp(path.join(tmpdir(), "astaad-media-"));
const failed: string[] = [];
let copied = 0;
let same = 0;

async function copy(file: ListBlobResultBlob, index: number) {
  const target = `${BUCKET}/${file.pathname}`;
  const [original, back] = [path.join(folder, `${index}-original`), path.join(folder, `${index}-back`)];
  const stored = async () => {
    const read = await wrangler("get", target, "--file", back);
    return read.ok ? digest(await readFile(back)) : null;
  };
  const response = await fetch(file.url);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!response.ok || bytes.length !== file.size) throw new Error(`could not be read whole (${response.status})`);
  if ((await stored()) === digest(bytes)) return void (same += 1);

  await writeFile(original, bytes);
  const type = TYPES[file.pathname.split(".").pop()!.toLowerCase()];
  const put = await wrangler(
    ...["put", target, "--file", original, "--content-type", type],
    ...["--cache-control", "public, max-age=31536000, immutable"]
  );
  if (!put.ok) throw new Error(put.output.trim().split("\n").slice(-3).join(" "));
  if ((await stored()) !== digest(bytes)) throw new Error("reads back different from the original");
  copied += 1;
}

const waiting = [...files.entries()];
await Promise.all(
  Array.from({ length: atOnce }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [index, file] = next;
      try {
        await copy(file, index);
      } catch (error) {
        failed.push(`${file.pathname}: ${error instanceof Error ? error.message : error}`);
      }
      await rm(path.join(folder, `${index}-original`), { force: true });
      await rm(path.join(folder, `${index}-back`), { force: true });
    }
  })
);
await rm(folder, { recursive: true });

console.log(`${copied} copied and checked, ${same} already there and identical, ${failed.length} failed.`);
if (failed.length) {
  console.error(`Run it again for these:\n  ${failed.join("\n  ")}`);
  process.exit(1);
}
