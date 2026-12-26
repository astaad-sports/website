import { describe, expect, test } from "bun:test";
import type { IncrementalCache, NextModeTagCache } from "@opennextjs/aws/types/overrides.js";

import { patientCache, patientTags } from "./patient";

const never = () => new Promise<never>(() => {});
const kept = { lastModified: 1, value: { kind: "FETCH" } };
const cacheWith = (get: () => Promise<unknown>) =>
  patientCache({ name: "store", get, set: async () => {}, delete: async () => {} } as unknown as IncrementalCache, 20);
const tagsWith = (read: () => Promise<unknown>, writeTags: () => Promise<void> = async () => {}) =>
  patientTags(
    { mode: "nextMode", name: "tags", getLastRevalidated: read, hasBeenRevalidated: read, isStale: read, writeTags } as unknown as NextModeTagCache,
    20
  );

describe("the data cache", () => {
  test("gives what is kept", async () => {
    expect(await cacheWith(async () => kept).get("a", "fetch")).toEqual(kept as never);
  });
  test("a stuck read counts as nothing kept", async () => {
    expect(await cacheWith(never).get("a", "fetch")).toBeNull();
  });
  test("keeps the store's name, which the deploy goes by", () => {
    expect(cacheWith(never).name).toBe("store");
  });
  test("still reports a failed read", async () => {
    expect(cacheWith(async () => Promise.reject(new Error("no"))).get("a", "fetch")).rejects.toThrow("no");
  });
});

describe("the cleared tags", () => {
  test("pass on the answer", async () => {
    const tags = tagsWith(async () => false);
    expect(await tags.hasBeenRevalidated(["products"], 1)).toBe(false);
  });
  test("a stuck read counts as cleared, never as current", async () => {
    const tags = tagsWith(never);
    expect(await tags.hasBeenRevalidated(["products"], 1)).toBe(true);
    expect(await tags.isStale?.(["products"], 1)).toBe(false);
  });
  test("an admin change waits until it is written", async () => {
    let written = false;
    await tagsWith(never, async () => {
      await Bun.sleep(40);
      written = true;
    }).writeTags(["products"]);
    expect(written).toBe(true);
  });
});
