import { expect, test } from "bun:test";

import { MEDIA_ORIGIN, mediaKey, mediaUrl, OLD_MEDIA_ORIGIN } from "./media";

test("a file's address and its key", () => {
  expect(mediaUrl("products/a.webp")).toBe("https://media.astaadsports.com/products/a.webp");
  expect(mediaKey(mediaUrl("products/a.webp"))).toBe("products/a.webp");
});

test("an address on the old store names the same key", () => {
  expect(mediaKey(`${OLD_MEDIA_ORIGIN}/site/home/a.webp`)).toBe("site/home/a.webp");
});

test("any other address is not one of ours", () => {
  expect(mediaKey("https://media.astaadsports.com.evil.example/products/a.webp")).toBeNull();
  expect(mediaKey("/uploads/products/a.webp")).toBeNull();
  expect(mediaKey(`${MEDIA_ORIGIN}/`)).toBeNull();
});
