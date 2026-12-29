import { vec2, type ViewLine } from "@grafita/core";
import { sectionFrame, warpOf, type ToneView } from "@grafita/views";
import * as fc from "fast-check";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { pictureCamera, pictureSize } from "./tone-picture.ts";

const RECT = { x: -1000, y: -500, w: 9000, h: 6000 };
const lineAt = (angle: number): ViewLine => ({
  a: vec2(700, -300),
  b: vec2(700 + 5000 * Math.cos(angle), -300 + 5000 * Math.sin(angle)),
});
const viewOf = (line: ViewLine, perspective: ToneView["perspective"]): ToneView => ({
  solids: [],
  line,
  perspective,
  depth: 40_000,
  rect: RECT,
  earth: [],
});

/** Where the picture puts a model point, in the drawing's millimetres. */
const seenAt = (view: ToneView, point: Vector3) => {
  const camera = pictureCamera(view, 1e5);
  const at = point.clone().applyMatrix4(camera.matrixWorldInverse);
  at.applyMatrix4(camera.projectionMatrix);
  return { s: RECT.x + ((at.x + 1) / 2) * RECT.w, z: RECT.y + ((at.y + 1) / 2) * RECT.h };
};

const angle = fc.double({ min: 0, max: 6, noNaN: true });
const coordinate = fc.integer({ min: -20_000, max: 20_000 });

describe("the picture under a section (M10.23)", () => {
  it("lands every point behind the plane where the section's lines put it (property)", async () => {
    const perspective = { vanish: vec2(2500, 900), distance: 12_000 };
    const warp = warpOf(perspective);
    await fc.assert(
      fc.property(angle, coordinate, coordinate, coordinate, (turn, x, y, z) => {
        const line = lineAt(turn);
        const p = sectionFrame(line).project(x, y, z);
        fc.pre(p.t >= 0);
        const seen = seenAt(viewOf(line, perspective), new Vector3(x, y, z));
        const drawn = warp(p);
        expect(seen.s).toBeCloseTo(drawn.s, 0);
        expect(seen.z).toBeCloseTo(drawn.z, 0);
      }),
    );
  });

  it("does the same with the parallel rays of an elevation (property)", async () => {
    await fc.assert(
      fc.property(angle, coordinate, coordinate, coordinate, (turn, x, y, z) => {
        const line = lineAt(turn);
        const p = sectionFrame(line).project(x, y, z);
        const seen = seenAt(viewOf(line, undefined), new Vector3(x, y, z));
        expect(seen.s).toBeCloseTo(p.s, 0);
        expect(seen.z).toBeCloseTo(p.z, 0);
      }),
    );
  });

  it("keeps the drawing's proportions, its longest side as asked", () => {
    expect(pictureSize(RECT, 3000)).toEqual({ width: 3000, height: 2000 });
    expect(pictureSize({ ...RECT, w: 0.001 }, 3000)).toEqual({ width: 1, height: 3000 });
  });
});
