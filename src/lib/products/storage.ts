import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import type { R2Bucket } from "@cloudflare/workers-types";

import { cloudflare } from "@/lib/cloudflare";
import { imageSize } from "@/lib/image-size";
import { mediaKey, mediaUrl } from "@/lib/media";

import { PRODUCT_LIMITS } from "./editor";
import {
  isVideoUploadPathname,
  MAX_VIDEO_BYTES,
  sniffVideo,
  STORED_VIDEO_TYPES,
  VIDEO_FILE_PATTERN,
  VIDEO_FOLDER,
  type StoredVideoType,
  type VideoPart,
  type VideoUpload,
} from "./videos";

// Uploaded photos: product photos, and review photos from customers and the
// admin. On Cloudflare they go to the R2 bucket MEDIA (see src/lib/media.ts);
// in local development they are kept in .uploads/ and served by
// src/app/uploads/<folder>/[file]/route.ts. In a Worker without the bucket,
// uploading is refused with a message saying what to set up.

/** The formats accepted, with the extension each is stored under. */
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
type ImageType = keyof typeof IMAGE_TYPES;

/** Where a photo is kept: a folder in the bucket (and in .uploads/). */
export type ImageFolder = "products" | "reviews";

/** The browser shrinks photos before upload, so a real one is well under this. */
const MAX_IMAGE_BYTES = PRODUCT_LIMITS.maxPhotoBytes;

const localDir = (folder: ImageFolder) => path.join(process.cwd(), ".uploads", folder);
const localUrlPrefix = (folder: ImageFolder) => `/uploads/${folder}/`;
/** Names the local store writes, and the only ones its routes serve. */
export const LOCAL_FILE_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export type StoredImage = { url: string; pathname: string; width: number | null; height: number | null };

export type StoreImageResult =
  | { ok: true; image: StoredImage }
  | { ok: false; error: string };

/** What every stored file is sent with. Names are random and never reused, so a browser can keep it. */
const CACHE_CONTROL = "public, max-age=31536000, immutable";

/** The bucket, when running on Cloudflare with one. */
const bucket = (): R2Bucket | null => cloudflare()?.env.MEDIA ?? null;

/** Where uploads go here: the bucket, the local folder, or nowhere (a Worker without a bucket keeps no files). */
export function storage(): "r2" | "local" | null {
  if (!cloudflare()) return "local";
  return bucket() ? "r2" : null;
}

/** The type the file's first bytes say it is, whatever its name claims. */
function sniff(bytes: Uint8Array): ImageType | null {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Save an uploaded photo under a new random name in `folder`. */
export async function storeImage(file: unknown, folder: ImageFolder = "products"): Promise<StoreImageResult> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo to upload." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "This photo is too large. Use one under 4 MB." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return { ok: false, error: "Use a JPG, PNG or WebP photo." };
  const size = imageSize(bytes, type);

  const where = storage();
  if (!where) {
    return { ok: false, error: "Photo storage is not set up. Add the MEDIA bucket to the Worker, then try again." };
  }

  const name = `${randomUUID()}.${IMAGE_TYPES[type]}`;
  const dimensions = { width: size?.width ?? null, height: size?.height ?? null };
  try {
    const media = bucket();
    if (media) {
      const key = `${folder}/${name}`;
      await media.put(key, bytes, { httpMetadata: { contentType: type, cacheControl: CACHE_CONTROL } });
      return { ok: true, image: { url: mediaUrl(key), pathname: key, ...dimensions } };
    }
    await mkdir(localDir(folder), { recursive: true });
    await writeFile(path.join(localDir(folder), name), bytes);
    return { ok: true, image: { url: `${localUrlPrefix(folder)}${name}`, pathname: `${folder}/${name}`, ...dimensions } };
  } catch (error) {
    console.error(`Storing a photo in ${folder} failed`, error);
    return { ok: false, error: "The photo could not be saved. Try again." };
  }
}

/** Delete a file of ours from the bucket. One still linked at the old store keeps its original there. */
async function removeFromBucket(url: string): Promise<void> {
  const key = mediaKey(url);
  if (key) await bucket()?.delete(key);
}

/**
 * Delete an uploaded photo's file. The photos that ship with the site (no
 * pathname) are left alone. A failure is logged, not raised: the photo is
 * already gone from its product or review.
 */
export async function removeStoredImage(image: { url: string; pathname: string | null }): Promise<void> {
  if (!image.pathname) return;
  try {
    const folder = (["products", "reviews"] as const).find((entry) => image.url.startsWith(localUrlPrefix(entry)));
    if (folder) {
      const name = image.url.slice(localUrlPrefix(folder).length);
      if (LOCAL_FILE_PATTERN.test(name)) await unlink(path.join(localDir(folder), name));
    } else await removeFromBucket(image.url);
  } catch (error) {
    console.error("Removing a photo file failed", error);
  }
}

/** A photo from the local store, for its route, or null. */
export async function readLocalImage(
  name: string,
  folder: ImageFolder = "products"
): Promise<{ bytes: Buffer; type: ImageType } | null> {
  if (!LOCAL_FILE_PATTERN.test(name)) return null;
  try {
    const bytes = await readFile(path.join(localDir(folder), name));
    const type = sniff(bytes);
    return type ? { bytes, type } : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Videos. Cloudflare caps a request at 100 MB and a Worker at 128 MB of
// memory, so the admin's browser sends one in parts, each passed on to the
// bucket (see src/app/api/admin/product-videos/route.ts), and the server
// checks the result. Locally they go to .uploads/videos/ through that route.

const LOCAL_VIDEO_DIR = path.join(process.cwd(), ".uploads", "videos");
const LOCAL_VIDEO_PREFIX = "/uploads/videos/";

export type StoredVideo = { url: string; pathname: string };

/** Save a video sent to this machine (local development only), under a new random name. */
export async function storeLocalVideo(
  body: ReadableStream<Uint8Array> | null
): Promise<{ ok: true; video: StoredVideo } | { ok: false; error: string }> {
  if (storage() !== "local") return { ok: false, error: "Videos are uploaded in parts here." };
  if (!body) return { ok: false, error: "Choose a video to upload." };
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = body.getReader();
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_VIDEO_BYTES) {
      await reader.cancel();
      return { ok: false, error: "This video is too large." };
    }
    chunks.push(read.value);
  }
  const bytes = Buffer.concat(chunks);
  const type = sniffVideo(bytes);
  if (!type) return { ok: false, error: "Use an MP4, MOV or WebM video." };
  const name = `${randomUUID()}.${STORED_VIDEO_TYPES[type]}`;
  try {
    await mkdir(LOCAL_VIDEO_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_VIDEO_DIR, name), bytes);
  } catch (error) {
    console.error("Storing a video locally failed", error);
    return { ok: false, error: "The video could not be saved. Try again." };
  }
  return { ok: true, video: { url: `${LOCAL_VIDEO_PREFIX}${name}`, pathname: `videos/${name}` } };
}

/** Start a video's upload in parts, under a new random name. */
export async function startVideoUpload(type: StoredVideoType): Promise<{ pathname: string; uploadId: string } | null> {
  const upload = await bucket()?.createMultipartUpload(
    `${VIDEO_FOLDER}/${randomUUID()}.${STORED_VIDEO_TYPES[type]}`,
    { httpMetadata: { contentType: type, cacheControl: CACHE_CONTROL } }
  );
  return upload ? { pathname: upload.key, uploadId: upload.uploadId } : null;
}

/** Store one part of a video. Sending a part again replaces it. */
export async function storeVideoPart(
  { pathname, uploadId }: VideoUpload,
  partNumber: number,
  bytes: ArrayBuffer
): Promise<VideoPart | null> {
  const part = await bucket()?.resumeMultipartUpload(pathname, uploadId).uploadPart(partNumber, bytes);
  return part ? { partNumber: part.partNumber, etag: part.etag } : null;
}

/** Join a video's parts, and keep the result only if it really is a video of ours within the limit. */
export async function finishVideoUpload({ pathname, uploadId }: VideoUpload, parts: VideoPart[]): Promise<StoredVideo | null> {
  const media = bucket();
  if (!media) return null;
  const { size } = await media.resumeMultipartUpload(pathname, uploadId).complete(parts);
  const start = await media.get(pathname, { range: { offset: 0, length: Math.min(16, size) } });
  const type = start && sniffVideo(new Uint8Array(await start.arrayBuffer()));
  if (size > MAX_VIDEO_BYTES || !type || !pathname.endsWith(`.${STORED_VIDEO_TYPES[type]}`)) {
    await media.delete(pathname);
    return null;
  }
  return { url: mediaUrl(pathname), pathname };
}

/** Drop the parts of an upload that failed. R2 also drops unfinished ones itself after a week. */
export async function cancelVideoUpload({ pathname, uploadId }: VideoUpload): Promise<void> {
  await bucket()?.resumeMultipartUpload(pathname, uploadId).abort();
}

/**
 * Whether `video` is an upload of ours that is really there: a random name in
 * the videos folder of the bucket (or of .uploads/videos/ locally), of a
 * video type and within the size limit.
 */
export async function isStoredVideo(video: StoredVideo): Promise<boolean> {
  const where = storage();
  if (where === "local") {
    const name = video.url.slice(LOCAL_VIDEO_PREFIX.length);
    const ours = video.url.startsWith(LOCAL_VIDEO_PREFIX) && VIDEO_FILE_PATTERN.test(name) && video.pathname === `videos/${name}`;
    return ours && (await readLocalVideo(name)) !== null;
  }
  if (where !== "r2" || !isVideoUploadPathname(video.pathname) || video.url !== mediaUrl(video.pathname)) return false;
  const file = await bucket()?.head(video.pathname);
  return (
    !!file && (file.httpMetadata?.contentType ?? "") in STORED_VIDEO_TYPES && file.size > 0 && file.size <= MAX_VIDEO_BYTES
  );
}

/** Delete a video's file. A failure is logged, not raised: the video is already gone from its product. */
export async function removeStoredVideo(video: { url: string; pathname: string | null }): Promise<void> {
  if (!video.pathname) return;
  try {
    if (video.url.startsWith(LOCAL_VIDEO_PREFIX)) {
      const name = video.url.slice(LOCAL_VIDEO_PREFIX.length);
      if (VIDEO_FILE_PATTERN.test(name)) await unlink(path.join(LOCAL_VIDEO_DIR, name));
    } else await removeFromBucket(video.url);
  } catch (error) {
    console.error("Removing a video file failed", error);
  }
}

/** A video from the local store, for its route, or null. */
export async function readLocalVideo(name: string): Promise<{ bytes: Buffer; type: StoredVideoType } | null> {
  if (!VIDEO_FILE_PATTERN.test(name)) return null;
  try {
    const bytes = await readFile(path.join(LOCAL_VIDEO_DIR, name));
    const type = sniffVideo(bytes);
    return type ? { bytes, type } : null;
  } catch {
    return null;
  }
}
