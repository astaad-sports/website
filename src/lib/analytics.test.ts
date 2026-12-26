import { expect, test } from "bun:test";

import { analyticsId, GA_MEASUREMENT_ID, META_PIXEL_ID, metaPixelId } from "./analytics";

test("the live site counts visits", () => {
  expect(analyticsId({ NODE_ENV: "production", DEPLOY_ENV: "production" })).toBe(GA_MEASUREMENT_ID);
  // A production build that is with DEPLOY_ENV unset.
  expect(analyticsId({ NODE_ENV: "production" })).toBe(GA_MEASUREMENT_ID);
});

test("development and preview deploys do not", () => {
  expect(analyticsId({ NODE_ENV: "development" })).toBeNull();
  expect(analyticsId({ NODE_ENV: "test" })).toBeNull();
  expect(analyticsId({ NODE_ENV: "production", DEPLOY_ENV: "preview" })).toBeNull();
  expect(analyticsId({})).toBeNull();
});

test("the Meta Pixel loads on the live site only", () => {
  expect(metaPixelId({ NODE_ENV: "production", DEPLOY_ENV: "production" })).toBe(META_PIXEL_ID);
  expect(metaPixelId({ NODE_ENV: "production" })).toBe(META_PIXEL_ID);
  expect(metaPixelId({ NODE_ENV: "development" })).toBeNull();
  expect(metaPixelId({ NODE_ENV: "production", DEPLOY_ENV: "preview" })).toBeNull();
});
