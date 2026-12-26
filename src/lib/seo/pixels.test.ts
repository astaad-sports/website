import { describe, expect, test } from "bun:test";

import { decodePng, drawOnPlate, encodePng, fitScale, isCutOut, visibleBox, type Pixels } from "./pixels";

/** A clear picture with one solid red box in it. */
function redBox(width: number, height: number, box: { left: number; top: number; width: number; height: number }): Pixels {
  const data = new Uint8Array(width * height * 4);
  for (let y = box.top; y < box.top + box.height; y++)
    for (let x = box.left; x < box.left + box.width; x++) data.set([200, 0, 0, 255], (y * width + x) * 4);
  return { width, height, data };
}

/** The box of pixels that aren't the plate. */
function drawnBox({ width, height, data }: Pixels, plate: number) {
  const alpha = new Uint8Array(data);
  for (let at = 0; at < data.length; at += 4) alpha[at + 3] = Math.abs(data[at + 1] - plate) > 100 ? 255 : 0;
  return visibleBox({ width, height, data: alpha })!;
}

test("a PNG reads back as it was written", () => {
  const picture = redBox(7, 5, { left: 1, top: 2, width: 3, height: 2 });
  const back = decodePng(encodePng(picture));
  expect([back.width, back.height]).toEqual([7, 5]);
  expect(Buffer.from(back.data).equals(Buffer.from(picture.data))).toBe(true);
});

test("a file that isn't a PNG, or stops short, is refused", () => {
  expect(() => decodePng(new Uint8Array([1, 2, 3]))).toThrow();
  expect(() => decodePng(encodePng(redBox(50, 50, { left: 0, top: 0, width: 9, height: 9 })).slice(0, 60))).toThrow();
});

test("a cut-out can be seen through; a photo can't", () => {
  expect(isCutOut(redBox(4, 4, { left: 0, top: 0, width: 2, height: 2 }))).toBe(true);
  expect(isCutOut(redBox(4, 4, { left: 0, top: 0, width: 4, height: 4 }))).toBe(false);
});

test("the visible part leaves the clear margins out", () => {
  const box = { left: 30, top: 5, width: 4, height: 90 };
  expect(visibleBox(redBox(100, 100, box))).toEqual(box);
  expect(visibleBox(redBox(10, 10, { left: 0, top: 0, width: 0, height: 0 }))).toBeNull();
});

describe("drawing", () => {
  const frame = { width: 300, height: 160, plate: 245 };

  test("a small picture in wide margins still fills the frame, in the middle", () => {
    const box = { left: 80, top: 80, width: 20, height: 20 };
    const scale = fitScale(box, 0, 280, 140);
    const drawn = drawnBox(drawOnPlate(redBox(100, 100, box), box, { ...frame, scale, degrees: 0 }), 245);
    expect(Math.abs(drawn.height - 140)).toBeLessThanOrEqual(8);
    expect(Math.abs(drawn.left + drawn.width / 2 - 150)).toBeLessThanOrEqual(1);
    expect(Math.abs(drawn.top + drawn.height / 2 - 80)).toBeLessThanOrEqual(1);
  });

  test("an upright bat turned to lie across stays inside, its top to the right", () => {
    const box = { left: 10, top: 0, width: 40, height: 400 };
    const cut = redBox(60, 400, box);
    // The top quarter is blue.
    for (let at = 0; at < 60 * 100; at++) if (cut.data[at * 4 + 3]) cut.data.set([0, 0, 200], at * 4);
    const scale = fitScale(box, 62, 280, 140);
    const picture = drawOnPlate(cut, box, { ...frame, scale, degrees: 62 });
    const drawn = drawnBox(picture, 245);
    expect(drawn.width).toBeLessThanOrEqual(281);
    expect(drawn.height).toBeLessThanOrEqual(141);
    expect(Math.max(drawn.width / 280, drawn.height / 140)).toBeGreaterThan(0.95);
    const blue: number[] = [];
    for (let at = 0; at < picture.data.length / 4; at++)
      if (picture.data[at * 4 + 2] > 180 && picture.data[at * 4] < 30) blue.push(at % 300);
    expect(blue.length).toBeGreaterThan(0);
    expect(Math.min(...blue)).toBeGreaterThan(150);
  });
});
