import { vec2, type View } from "@grafita/core";
import { segmentDistance } from "@grafita/geometry";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { DrawingPrimitive, LinePrimitive } from "../primitives/primitives.ts";
import { house, planView, registries } from "../testing/view-testing.ts";
import type { Point3 } from "./section-frame.ts";
import { perspectiveOf, squeezeAt, warpOf } from "./section-perspective.ts";
import { deriveSection, sectionSolids } from "./section-view.ts";

const P = { vanish: vec2(3000, 1500), distance: 8000 };
const warp = warpOf(P);
const coordinate = fc.integer({ min: -50_000, max: 50_000 });
const depth = fc.integer({ min: 0, max: 100_000 });
const point = fc.record({ s: coordinate, z: coordinate, t: depth });

const section = (patch: Partial<View> = {}): View =>
  planView({
    kind: "section",
    line: { a: vec2(-500, 2000), b: vec2(5500, 2000) },
    depth: 8000,
    ...patch,
  });
const linesOf = (drawn: readonly DrawingPrimitive[]): LinePrimitive[] =>
  drawn.filter((p): p is LinePrimitive => p.kind === "line" && p.style === "beyond");

describe("a section in perspective (M10.23)", () => {
  it("keeps the cut plane at its true size (property)", async () => {
    await fc.assert(
      fc.property(coordinate, coordinate, (s, z) => {
        const q = warp({ s, z, t: 0 });
        expect(q.s).toBeCloseTo(s, 6);
        expect(q.z).toBeCloseTo(z, 6);
        expect(q.t).toBe(0);
      }),
    );
  });

  it("brings what is behind closer to the vanishing point, in the same order (property)", async () => {
    const away = (p: Point3) => Math.hypot(p.s - P.vanish.x, p.z - P.vanish.y);
    await fc.assert(
      fc.property(point, fc.integer({ min: 1, max: 5000 }), (p, more) => {
        const near = warp(p);
        const far = warp({ ...p, t: p.t + more });
        expect(away(far)).toBeLessThanOrEqual(away(near) + 1e-9);
        expect(far.t).toBeGreaterThan(near.t);
      }),
    );
  });

  it("keeps straight lines straight (property)", async () => {
    await fc.assert(
      fc.property(point, point, fc.double({ min: 0, max: 1, noNaN: true }), (a, b, k) => {
        const mix = (u: number, v: number) => u + (v - u) * k;
        const [p, q] = [warp(a), warp(b)];
        const m = warp({ s: mix(a.s, b.s), z: mix(a.z, b.z), t: mix(a.t, b.t) });
        const cross = (q.s - p.s) * (m.z - p.z) - (q.z - p.z) * (m.s - p.s);
        expect(Math.abs(cross)).toBeLessThan(1e-3 * (1 + Math.hypot(q.s - p.s, q.z - p.z)) * 10);
      }),
    );
  });

  it("squeezes small depth differences as it squeezes depth", () => {
    const at = (t: number) => warp({ s: 0, z: 0, t }).t;
    const measured = (at(4001) - at(3999)) / 2;
    expect(squeezeAt(P)(at(4000))).toBeCloseTo(measured, 5);
  });

  it("puts the vanishing point low in the middle and the viewer at 1.5 times the drawing", () => {
    const view = section({ perspective: {} });
    const solids = sectionSolids(house(), view, registries.solids);
    const { vanish, distance } = perspectiveOf(view, solids) ?? P;
    expect(vanish.x).toBeCloseTo(3000);
    expect(vanish.y).toBeGreaterThan(0);
    expect(vanish.y).toBeLessThan(1000);
    expect(distance).toBeCloseTo(1.5 * 5150, -1);
    expect(perspectiveOf(section(), solids)).toBeUndefined();
  });

  it("does not move what is cut, and equals the orthogonal section from very far", () => {
    const flat = deriveSection(house(), section(), registries.solids);
    const near = deriveSection(house(), section({ perspective: {} }), registries.solids);
    const cut = (drawn: readonly DrawingPrimitive[]) =>
      drawn.filter((p) => p.kind === "fill" && p.tone === "cut");
    expect(cut(near)).toEqual(cut(flat));
    const far = deriveSection(
      house(),
      section({ perspective: { distance: 10_000_000 } }),
      registries.solids,
    );
    // The same picture: each line of one lies on the other (lines that fall on each other in the
    // orthogonal drawing may hide one another in the perspective one, so lengths differ).
    const covers = (drawn: readonly DrawingPrimitive[], l: LinePrimitive) => {
      const middle = vec2((l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2);
      return drawn.some((p) => p.kind === "line" && segmentDistance(middle, p.a, p.b) < 25);
    };
    expect(linesOf(far).filter((l) => !covers(flat, l))).toEqual([]);
    expect(linesOf(flat).filter((l) => !covers(far, l))).toEqual([]);
    // In perspective the far wall's corners stand inside its true outline.
    const xs = linesOf(near).flatMap((l) => [l.a.x, l.b.x]);
    expect(Math.min(...xs)).toBeGreaterThan(425);
  });

  it("draws nothing behind the cut walls in perspective either", () => {
    const drawn = deriveSection(house(), section({ perspective: {} }), registries.solids);
    const inside = linesOf(drawn).filter((l) => {
      const [x, z] = [(l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2];
      return x > 430 && x < 570 && z > 50 && z < 2750;
    });
    expect(inside).toHaveLength(0);
  });
});
