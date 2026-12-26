import "server-only";

import type { ImagesBinding, ReadableStream as WorkerStream } from "@cloudflare/workers-types";

import { SHARE_IMAGE_SIZE } from "./metadata";
import { decodePng, drawOnPlate, encodePng, fitScale, isCutOut, visibleBox } from "./pixels";

/** The store's light plate (`--surface-sunken`, #f5f5f5), behind the cut-out. */
const PLATE = 0xf5;
/** Clear space around the product, in pixels. */
const MARGIN = 48;
/** A cut-out this many times taller than wide is a bat standing upright. */
const UPRIGHT = 2.5;
/** How far an upright bat is turned, in degrees, to lie across the wide frame. */
const SLANT = 62;
/** The long edge a photo is read at: about the size it is drawn. */
const READ_AT = 1200;

const stream = (bytes: Uint8Array<ArrayBuffer>) => new Blob([bytes]).stream() as unknown as WorkerStream<Uint8Array>;
const bytesOf = async (result: { response(): { arrayBuffer(): Promise<ArrayBuffer> } }) =>
  new Uint8Array(await result.response().arrayBuffer());

/**
 * A product photo as the 1200x630 JPEG a shared link shows. Product photos
 * are transparent WebP cut-outs, which previews draw on black or not at all:
 * the cut-out is trimmed, laid on the plate and, for a bat standing upright,
 * turned to fill the frame. A photo with a background of its own fills the
 * frame as it is.
 */
export async function shareImage(
  photo: Uint8Array<ArrayBuffer>,
  images: ImagesBinding
): Promise<Uint8Array<ArrayBuffer>> {
  const { width, height } = SHARE_IMAGE_SIZE;
  const jpeg = { format: "image/jpeg", quality: 86 } as const;
  const cut = decodePng(
    await bytesOf(
      await images
        .input(stream(photo))
        .transform({ width: READ_AT, height: READ_AT, fit: "scale-down" })
        .output({ format: "image/png" })
    )
  );
  const box = isCutOut(cut) ? visibleBox(cut) : null;
  if (!box) {
    return bytesOf(await images.input(stream(photo)).transform({ width, height, fit: "cover" }).output(jpeg));
  }

  const degrees = box.height > box.width * UPRIGHT ? SLANT : 0;
  const scale = fitScale(box, degrees, width - MARGIN * 2, height - MARGIN * 2);
  const picture = drawOnPlate(cut, box, { width, height, plate: PLATE, scale, degrees });
  return bytesOf(await images.input(stream(encodePng(picture))).output(jpeg));
}
