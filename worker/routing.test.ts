import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

import { canonicalRedirect, DAILY_JOBS, imageCacheKey, jobsFor } from "./routing";

const LIVE = { SITE_URL: "https://astaadsports.com", DEPLOY_ENV: "production" };
const PREVIEW = { ...LIVE, DEPLOY_ENV: "preview" };

test("www. goes to the bare domain, keeping the page and its query", () => {
  expect(canonicalRedirect("http://www.astaadsports.com/bats/goat?size=6", LIVE)).toBe(
    "https://astaadsports.com/bats/goat?size=6"
  );
});

test("the live site's workers.dev address goes to the domain; a preview's stays", () => {
  const address = "https://astaad-sports.someone.workers.dev/shop?x=1";
  expect(canonicalRedirect(address, LIVE)).toBe("https://astaadsports.com/shop?x=1");
  expect(canonicalRedirect(address, PREVIEW)).toBeNull();
});

test("a path that looks like another site stays on this one", () => {
  expect(canonicalRedirect("https://a.b.workers.dev//evil.example/x", LIVE)).toStartWith("https://astaadsports.com/");
});

test("the domain itself is served", () => {
  expect(canonicalRedirect("https://astaadsports.com/", LIVE)).toBeNull();
});

test("a resized photo is kept once for each format, and nothing else is kept", () => {
  const photo = "https://astaadsports.com/_next/image?url=x&w=640&q=75";
  const webp = imageCacheKey("GET", photo, "image/avif,image/webp,*/*");
  expect(webp).not.toBeNull();
  expect(imageCacheKey("GET", photo, "image/webp")).toBe(webp);
  expect(imageCacheKey("GET", photo, null)).not.toBe(webp);
  expect(imageCacheKey("GET", photo.replace("640", "828"), "image/webp")).not.toBe(webp);
  expect(imageCacheKey("HEAD", photo, "image/webp")).toBeNull();
  expect(imageCacheKey("GET", "https://astaadsports.com/account", "image/webp")).toBeNull();
});

test("a preview deploy runs no jobs, so no customer is emailed twice", () => {
  for (const cron of Object.keys(DAILY_JOBS)) {
    expect(jobsFor(cron, LIVE).length).toBeGreaterThan(0);
    expect(jobsFor(cron, PREVIEW)).toEqual([]);
    expect(jobsFor(cron, {})).toEqual([]);
  }
  expect(jobsFor("0 0 * * *", LIVE)).toEqual([]);
});

test("wrangler.jsonc starts exactly the crons that have jobs", () => {
  const config = readFileSync(path.join(import.meta.dir, "..", "wrangler.jsonc"), "utf8");
  const crons = JSON.parse(/"crons":\s*(\[[^\]]*\])/.exec(config)![1]);
  expect(crons.sort()).toEqual(Object.keys(DAILY_JOBS).sort());
});
