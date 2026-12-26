import { z } from "zod";

import { getProductById } from "@/db/products";
import { isAdmin } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/session";
import {
  cancelVideoUpload,
  finishVideoUpload,
  startVideoUpload,
  storage,
  storeLocalVideo,
  storeVideoPart,
} from "@/lib/products/storage";
import { isVideoPart, isVideoUploadPathname, MAX_VIDEO_PARTS, STORED_VIDEO_TYPES, VIDEO_PART_BYTES } from "@/lib/products/videos";

const refuse = (error: string, status: number) => Response.json({ error }, { status });
const NOT_ADMIN = "Only store admins can upload videos. Sign in again.";
const STOPPED = "The upload could not be finished. Try again.";

const upload = { pathname: z.string().refine(isVideoUploadPathname), uploadId: z.string().min(1).max(2000) };
const Step = z.discriminatedUnion("step", [
  z.object({
    step: z.literal("start"),
    productId: z.uuid(),
    type: z.enum(Object.keys(STORED_VIDEO_TYPES) as [keyof typeof STORED_VIDEO_TYPES]),
  }),
  z.object({
    step: z.literal("finish"),
    ...upload,
    parts: z
      .array(z.object({ partNumber: z.int().min(1).max(MAX_VIDEO_PARTS), etag: z.string().min(1).max(200) }))
      .min(1)
      .max(MAX_VIDEO_PARTS),
  }),
  z.object({ step: z.literal("cancel"), ...upload }),
]);

/**
 * Product video uploads from the admin's editor, admins only. The browser
 * starts one here, sends the file in parts (PUT) and finishes it here, which
 * answers the video's address. The file only becomes a product's video once
 * addVideo has checked it.
 */
export async function POST(request: Request) {
  if (!isAdmin(await getCurrentUser())) return refuse(NOT_ADMIN, 403);
  if (storage() !== "r2") return refuse("Video storage is not set up. Add the MEDIA bucket to the Worker.", 503);

  const parsed = Step.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return refuse(STOPPED, 400);
  const body = parsed.data;
  try {
    if (body.step === "start") {
      if (!(await getProductById(body.productId))) return refuse("This product no longer exists.", 404);
      return Response.json(await startVideoUpload(body.type));
    }
    if (body.step === "cancel") {
      await cancelVideoUpload(body);
      return Response.json({});
    }
    const video = await finishVideoUpload(body, body.parts);
    return video ? Response.json(video) : refuse("Use an MP4, MOV or WebM video.", 400);
  } catch (error) {
    console.error(`Video upload: ${body.step} failed`, error);
    return refuse(STOPPED, 400);
  }
}

/**
 * One part of a video, named by ?pathname, ?uploadId and ?part, answering
 * what finishing needs. In local development, the whole video: kept in
 * .uploads/videos/, answering its address.
 */
export async function PUT(request: Request) {
  if (!isAdmin(await getCurrentUser())) return refuse(NOT_ADMIN, 403);
  if (storage() !== "r2") {
    const stored = await storeLocalVideo(request.body);
    return stored.ok ? Response.json(stored.video) : refuse(stored.error, 400);
  }

  const query = new URL(request.url).searchParams;
  const parsed = z.object(upload).safeParse({ pathname: query.get("pathname"), uploadId: query.get("uploadId") });
  const partNumber = Number(query.get("part"));
  // Turned away by its declared size first, so nothing large is read into memory.
  if (!parsed.success || Number(request.headers.get("content-length")) > VIDEO_PART_BYTES) return refuse(STOPPED, 400);
  const bytes = await request.arrayBuffer();
  if (!isVideoPart(partNumber, bytes.byteLength)) return refuse(STOPPED, 400);
  try {
    return Response.json(await storeVideoPart(parsed.data, partNumber, bytes));
  } catch (error) {
    console.error(`Video upload: part ${partNumber} failed`, error);
    return refuse(STOPPED, 400);
  }
}
