import { expect, test } from "bun:test";

import { absoluteUrl, siteUrl } from "./site";

test("SITE_URL comes first, without a trailing slash", () => {
  expect(siteUrl({ SITE_URL: "https://astaadsports.com/" })).toBe("https://astaadsports.com");
  expect(siteUrl({ SITE_URL: " https://astaadsports.com " })).toBe("https://astaadsports.com");
  expect(siteUrl({ SITE_URL: "http://localhost:3001" })).toBe("http://localhost:3001");
});

test("a bare domain gets https://", () => {
  expect(siteUrl({ SITE_URL: "astaadsports.com" })).toBe("https://astaadsports.com");
});

test("without it, localhost", () => {
  expect(siteUrl({ SITE_URL: "  " })).toBe("http://localhost:3000");
  expect(siteUrl({})).toBe("http://localhost:3000");
});

test("a value that is not an http(s) address is skipped", () => {
  expect(siteUrl({ SITE_URL: "javascript:alert(1)" })).toBe("http://localhost:3000");
  expect(siteUrl({ SITE_URL: "ftp://astaadsports.com" })).toBe("http://localhost:3000");
  expect(siteUrl({ SITE_URL: "https://" })).toBe("http://localhost:3000");
});

test("a path gets the site's address; a full address is left alone", () => {
  expect(absoluteUrl("/bats/goat", "https://astaadsports.com")).toBe("https://astaadsports.com/bats/goat");
  expect(absoluteUrl("/", "https://astaadsports.com")).toBe("https://astaadsports.com");
  expect(absoluteUrl("https://blob.example/products/a.webp", "https://astaadsports.com")).toBe(
    "https://blob.example/products/a.webp"
  );
});
