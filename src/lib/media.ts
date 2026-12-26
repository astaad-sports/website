// Where the store's photos and videos are served from. They live in the R2
// bucket MEDIA (wrangler.jsonc), public at this address, and a file's address
// is this origin plus its key: "products/<name>.webp", "site/home/<name>.webp".

export const MEDIA_ORIGIN = "https://media.astaadsports.com";

/**
 * The Vercel Blob store the files came from. Every file kept its path, so an
 * address there names the same key. Still served by the image optimiser until
 * no link points at it (scripts/switch-media-links.ts moves them).
 */
export const OLD_MEDIA_ORIGIN = "https://otr4jcwn8kcd1aqi.public.blob.vercel-storage.com";

export function mediaUrl(key: string): string {
  return `${MEDIA_ORIGIN}/${key}`;
}

/** The key of a file of ours from its address, or null for any other address. */
export function mediaKey(url: string): string | null {
  for (const origin of [MEDIA_ORIGIN, OLD_MEDIA_ORIGIN]) {
    if (url.startsWith(`${origin}/`)) return url.slice(origin.length + 1) || null;
  }
  return null;
}
