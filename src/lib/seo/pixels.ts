// Drawing for share pictures (share-image.ts), on plain arrays of pixels. The
// Images service Cloudflare gives a Worker converts and resizes, but it only
// turns pictures by quarter turns and can't tell where a cut-out's edges are.

import { deflateSync, inflateSync } from "node:zlib";

/** Pixels in rows from the top left, four bytes each: red, green, blue, alpha. */
export interface Pixels {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const PNG_START = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Bytes a pixel takes, by PNG colour type: grey, colour, palette, grey with alpha, colour with alpha. */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/** Read a PNG of 8 bits a channel that isn't interlaced, which is what the Images service writes. */
export function decodePng(png: Uint8Array): Pixels {
  if (!PNG_START.every((byte, index) => png[index] === byte)) throw new Error("Not a PNG");
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let width = 0;
  let height = 0;
  let type = 0;
  let palette = new Uint8Array();
  let clear = new Uint8Array();
  const parts: Uint8Array[] = [];
  for (let at = 8; at + 8 <= png.length; ) {
    const length = view.getUint32(at);
    const name = String.fromCharCode(...png.subarray(at + 4, at + 8));
    const body = png.subarray(at + 8, at + 8 + length);
    if (name === "IHDR") {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);
      type = body[9];
      if (body[8] !== 8 || body[12] !== 0 || !(type in CHANNELS)) throw new Error("Unsupported kind of PNG");
    } else if (name === "PLTE") palette = new Uint8Array(body);
    else if (name === "tRNS") clear = new Uint8Array(body);
    else if (name === "IDAT") parts.push(body);
    else if (name === "IEND") break;
    at += length + 12;
  }

  const channels = CHANNELS[type];
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(parts));
  if (!width || raw.length < (stride + 1) * height) throw new Error("Incomplete PNG");

  // Each row is stored as differences from the pixels to the left and above.
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const from = y * (stride + 1) + 1;
    const to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? rows[to + x - channels] : 0;
      const up = y > 0 ? rows[to + x - stride] : 0;
      const corner = x >= channels && y > 0 ? rows[to + x - stride - channels] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const [a, b, c] = [Math.abs(up - corner), Math.abs(left - corner), Math.abs(left + up - 2 * corner)];
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      rows[to + x] = raw[from + x] + guess;
    }
  }

  const data = new Uint8Array(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const from = pixel * channels;
    const to = pixel * 4;
    if (type === 3) {
      const entry = rows[from];
      data.set(palette.subarray(entry * 3, entry * 3 + 3), to);
      data[to + 3] = clear[entry] ?? 255;
    } else {
      const grey = channels < 3;
      data[to] = rows[from];
      data[to + 1] = rows[grey ? from : from + 1];
      data[to + 2] = rows[grey ? from : from + 2];
      data[to + 3] = channels === 2 ? rows[from + 1] : channels === 4 ? rows[from + 3] : 255;
    }
  }
  return { width, height, data };
}

const CRC = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function chunk(name: string, body: Uint8Array): Buffer {
  const out = Buffer.alloc(body.length + 12);
  out.writeUInt32BE(body.length, 0);
  out.write(name, 4, "latin1");
  out.set(body, 8);
  let crc = 0xffffffff;
  for (let at = 4; at < body.length + 8; at++) crc = CRC[(crc ^ out[at]) & 0xff] ^ (crc >>> 8);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, body.length + 8);
  return out;
}

/** Write pixels as a PNG, quickly rather than small: the Images service turns it into the final file. */
export function encodePng({ width, height, data }: Pixels): Uint8Array<ArrayBuffer> {
  const rows = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return new Uint8Array(
    Buffer.concat([
      Buffer.from(PNG_START),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(rows, { level: 1 })),
      chunk("IEND", new Uint8Array()),
    ])
  );
}

/** Whether any of the picture can be seen through: a cut-out, not a photo with its own background. */
export function isCutOut({ data }: Pixels): boolean {
  for (let at = 3; at < data.length; at += 4) if (data[at] < 250) return true;
  return false;
}

/** The part of a cut-out that isn't clear, or null when it all is. */
export function visibleBox({ width, height, data }: Pixels): Box | null {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= 10) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** How much to scale a box, turned by `degrees`, to fill `width` by `height` without crossing it. */
export function fitScale(box: { width: number; height: number }, degrees: number, width: number, height: number): number {
  const [sin, cos] = [Math.abs(Math.sin((degrees * Math.PI) / 180)), Math.abs(Math.cos((degrees * Math.PI) / 180))];
  return Math.min(
    width / (box.width * cos + box.height * sin),
    height / (box.width * sin + box.height * cos)
  );
}

/** Draw `box` of a cut-out in the middle of a plain plate, scaled and turned clockwise by `degrees`. */
export function drawOnPlate(
  cut: Pixels,
  box: Box,
  { width, height, plate, scale, degrees }: { width: number; height: number; plate: number; scale: number; degrees: number }
): Pixels {
  const data = new Uint8Array(width * height * 4).fill(255);
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const middleX = box.left + box.width / 2;
  const middleY = box.top + box.height / 2;
  // Shrinking skips pixels, so each one drawn is the average of several looked up.
  const samples = scale < 0.8 ? 2 : 1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let [red, green, blue, alpha] = [0, 0, 0, 0];
      for (let sample = 0; sample < samples * samples; sample++) {
        const dx = (x + ((sample % samples) + 0.5) / samples - width / 2) / scale;
        const dy = (y + (Math.floor(sample / samples) + 0.5) / samples - height / 2) / scale;
        // Where this point comes from in the cut-out, between four of its pixels.
        const fromX = dx * cos + dy * sin + middleX - 0.5;
        const fromY = dy * cos - dx * sin + middleY - 0.5;
        const x0 = Math.floor(fromX);
        const y0 = Math.floor(fromY);
        if (x0 < -1 || y0 < -1 || x0 >= cut.width || y0 >= cut.height) continue;
        for (let corner = 0; corner < 4; corner++) {
          const cx = x0 + (corner & 1);
          const cy = y0 + (corner >> 1);
          if (cx < 0 || cy < 0 || cx >= cut.width || cy >= cut.height) continue;
          const share = (1 - Math.abs(fromX - cx)) * (1 - Math.abs(fromY - cy));
          const at = (cy * cut.width + cx) * 4;
          const weight = (share * cut.data[at + 3]) / 255;
          red += cut.data[at] * weight;
          green += cut.data[at + 1] * weight;
          blue += cut.data[at + 2] * weight;
          alpha += weight;
        }
      }
      const total = samples * samples;
      const behind = plate * (1 - alpha / total);
      const to = (y * width + x) * 4;
      data[to] = Math.round(red / total + behind);
      data[to + 1] = Math.round(green / total + behind);
      data[to + 2] = Math.round(blue / total + behind);
    }
  }
  return { width, height, data };
}
