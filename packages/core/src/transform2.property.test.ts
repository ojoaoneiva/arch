import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  applyAffine,
  IDENTITY,
  lengthFactor,
  mirrors,
  reflection,
  rotation,
  scaling,
  compose,
  translation,
} from "./transform2.ts";
import { length2, sub2, vec2, type Vec2 } from "./vector.ts";

const coord = fc.double({ min: -1e6, max: 1e6, noNaN: true });
const point = fc.record({ x: coord, y: coord }).map(({ x, y }) => vec2(x, y));
const angle = fc.double({ min: -10, max: 10, noNaN: true });
const close = (a: Vec2, b: Vec2): boolean => length2(sub2(a, b)) < 1e-3;

describe("plan transforms", () => {
  it("rotation keeps distances and the centre", async () => {
    await fc.assert(
      fc.property(point, point, point, angle, (c, p, q, t) => {
        const m = rotation(c, t);
        const before = length2(sub2(p, q));
        const after = length2(sub2(applyAffine(m, p), applyAffine(m, q)));
        return Math.abs(before - after) < 1e-3 && close(applyAffine(m, c), c) && !mirrors(m);
      }),
    );
  });

  it("mirroring twice gives the point back and fixes the mirror line", async () => {
    await fc.assert(
      fc.property(point, point, point, (p, q, x) => {
        fc.pre(length2(sub2(p, q)) > 1);
        const m = reflection(p, q);
        return (
          close(applyAffine(m, applyAffine(m, x)), x) && close(applyAffine(m, p), p) && mirrors(m)
        );
      }),
    );
  });

  it("composition equals applying one transform after the other", async () => {
    await fc.assert(
      fc.property(point, point, angle, point, (c, d, t, x) => {
        const first = rotation(c, t);
        const second = translation(d);
        return close(
          applyAffine(compose(first, second), x),
          applyAffine(second, applyAffine(first, x)),
        );
      }),
    );
  });

  it("scaling multiplies lengths by its factor", () => {
    const m = scaling(vec2(100, 100), 2.5);
    expect(lengthFactor(m)).toBeCloseTo(2.5);
    expect(applyAffine(m, vec2(200, 100))).toEqual(vec2(350, 100));
    expect(applyAffine(IDENTITY, vec2(3, 4))).toEqual(vec2(3, 4));
  });
});
