// Google Analytics for the store. Pure: tests pass their own environment.

/** The store's Google Analytics 4 property. A measurement ID is public: it is in every page that loads the tag. */
export const GA_MEASUREMENT_ID = "G-TNY9RSYC4S";

/** The store's Google Ads account, loaded by the same Google tag. Public like the measurement ID. */
export const GOOGLE_ADS_ID = "AW-18538906934";

/** Where a paid order is counted in Google Ads: its "Website purchases" conversion. */
export const ADS_PURCHASE_CONVERSION = `${GOOGLE_ADS_ID}/e3eTCO2cy6odELaKhYhF`;

/** The store's Meta (Facebook and Instagram) Pixel. Public like the measurement ID. */
export const META_PIXEL_ID = "437665141536589";

/** The live site: a production build that is not a preview deploy (DEPLOY_ENV in wrangler.jsonc). */
export function isLiveSite(env: Record<string, string | undefined> = process.env): boolean {
  if (env.NODE_ENV !== "production") return false;
  return !env.DEPLOY_ENV || env.DEPLOY_ENV === "production";
}

/**
 * The measurement ID where visits should be counted: the live site only.
 * Null in development and on preview deploys, so our own work on the
 * store never shows up as visitors.
 */
export function analyticsId(env: Record<string, string | undefined> = process.env): string | null {
  return isLiveSite(env) ? GA_MEASUREMENT_ID : null;
}

/** The Meta Pixel ID where visits should be counted: the live site only, like analyticsId. */
export function metaPixelId(env: Record<string, string | undefined> = process.env): string | null {
  return isLiveSite(env) ? META_PIXEL_ID : null;
}
