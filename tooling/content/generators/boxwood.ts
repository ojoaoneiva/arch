/**
 * Boxwood (Buxus sempervirens) from the author's scans (M9), as gardens use it: a clipped ball,
 * a cone and a hedge block. The clipped surface is a light solid (a sphere, a cone, a box)
 * carrying the tiling hedge image; sprig cards stick out of it, so the outline is leafy and not
 * a smooth shell. The hedge material is opaque and not a leaf material: it does not sway.
 *
 * Metres, Y up (glTF).
 */
import type { AtlasRect } from "./frond-atlas.ts";
import { heading } from "./leaf-card.ts";
import {
  add,
  builder,
  cross,
  mul,
  norm,
  perpendicular,
  random,
  sub,
  type Builder,
  type V3,
} from "./mesh-builder.ts";
import { barkMaterial, bledAtlas, leafMaterial, once } from "./plant-kit.ts";
import type { PlantPart } from "./plant-document.ts";
import { packAtlas } from "./scan-atlas.ts";
import { leafScans, texture } from "./scan-load.ts";

/** The hedge image repeats every this many metres. */
const TILE = 0.45;

const kit = once(async () => {
  const atlas = packAtlas(await leafScans("boxwood", ["sprig-green.jpg", "sprig-new.jpg"]), 1024);
  const hedge = barkMaterial("boxwood", await texture("boxwood", "hedge.jpg"), 3);
  return {
    rects: atlas.rects,
    leaves: leafMaterial("boxwood", bledAtlas(atlas.pixels)),
    hedge: { ...hedge, name: "boxwood-hedge", roughness: 0.85 },
  };
});

/** A point on the clipped surface and its outward normal, for (s, t) in [0, 1]². */
type Shape = (s: number, t: number) => { p: V3; n: V3 };

const ball =
  (radius: number): Shape =>
  (s, t) => {
    const [a, e] = [s * 2 * Math.PI, (t - 0.5) * Math.PI];
    const n = heading(a, e);
    return { p: add(mul(n, radius), [0, radius, 0]), n };
  };

const cone =
  (radius: number, height: number): Shape =>
  (s, t) => {
    const a = s * 2 * Math.PI;
    const r = radius * (1 - t) + 0.02;
    const slope = Math.atan2(radius, height);
    return { p: [Math.cos(a) * r, height * t, Math.sin(a) * r], n: heading(a, slope) };
  };

/** The surface as a grid of `rows` × `cols`, the image tiled by arc length. */
const surface = (b: Builder, shape: Shape, [rows, cols]: readonly [number, number]): void => {
  const first = b.vertex(shape(0, 0).p, shape(0, 0).n, 0, 0);
  for (let j = 0; j <= rows; j += 1)
    for (let i = 0; i <= cols; i += 1) {
      const { p, n } = shape(i / cols, j / rows);
      if (i === 0 && j === 0) continue;
      const around = Math.hypot(p[0], p[2]) * 2 * Math.PI * (i / cols);
      b.vertex(p, n, around / TILE, p[1] / TILE);
    }
  for (let j = 0; j < rows; j += 1)
    for (let i = 0; i < cols; i += 1) {
      const a = first + j * (cols + 1) + i;
      // Counter-clockwise seen from outside: around (azimuth) then up turns inwards, so reversed.
      b.triangle(a, a + cols + 2, a + 1);
      b.triangle(a, a + cols + 1, a + cols + 2);
    }
};

/** One face of a box: corner `o`, edges `u` and `v`, normal `n`. */
const face = (b: Builder, [o, u, v, n]: readonly [V3, V3, V3, V3]): void => {
  const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
  const k = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([x, y]) =>
    b.vertex(
      add(add(o, mul(u, x ?? 0)), mul(v, y ?? 0)),
      n,
      ((x ?? 0) * lu) / TILE,
      ((y ?? 0) * lv) / TILE,
    ),
  );
  b.triangle(k[0] ?? 0, k[1] ?? 0, k[2] ?? 0);
  b.triangle(k[0] ?? 0, k[2] ?? 0, k[3] ?? 0);
};

const block = (b: Builder, [l, w, h]: readonly [number, number, number]): Shape => {
  const [x, z] = [l / 2, w / 2];
  const faces: readonly [V3, V3, V3, V3][] = [
    [
      [-x, 0, z],
      [l, 0, 0],
      [0, h, 0],
      [0, 0, 1],
    ],
    [
      [x, 0, -z],
      [-l, 0, 0],
      [0, h, 0],
      [0, 0, -1],
    ],
    [
      [x, 0, z],
      [0, 0, -w],
      [0, h, 0],
      [1, 0, 0],
    ],
    [
      [-x, 0, -z],
      [0, 0, w],
      [0, h, 0],
      [-1, 0, 0],
    ],
    [
      [-x, h, z],
      [l, 0, 0],
      [0, 0, -w],
      [0, 1, 0],
    ],
  ];
  faces.forEach((f) => {
    face(b, f);
  });
  // Sprigs: on a random face, weighted by area (the top counts as two sides).
  return (s, t) => {
    const f = faces[Math.min(4, Math.floor(s * 5))] as [V3, V3, V3, V3];
    const [fs, ft] = [(s * 5) % 1, t];
    return { p: add(add(f[0], mul(f[1], fs)), mul(f[2], ft)), n: f[3] };
  };
};

/** A flat sprig at `p`: base on the surface, tip `d`, face turned to `n`. */
const sprig = (
  b: Builder,
  [p, d, n]: readonly [V3, V3, V3],
  [rect, length]: readonly [AtlasRect, number],
): void => {
  const side = mul(norm(cross(n, d)), (length * rect.aspect) / 2);
  const tip = add(p, mul(d, length));
  const corners: readonly [V3, number, number][] = [
    [sub(p, side), rect.u0, rect.v1],
    [add(p, side), rect.u1, rect.v1],
    [add(tip, side), rect.u1, rect.v0],
    [sub(tip, side), rect.u0, rect.v0],
  ];
  const k = corners.map(([q, u, v]) => b.vertex(q, n, u, v));
  b.triangle(k[0] ?? 0, k[1] ?? 0, k[2] ?? 0);
  b.triangle(k[0] ?? 0, k[2] ?? 0, k[3] ?? 0);
};

/** Sprig cards over the shape, nearly flat on it and tilted a little out, like clipped growth. */
const sprigs = (
  b: Builder,
  shape: Shape,
  count: number,
  ctx: { rects: readonly AtlasRect[]; rnd: () => number },
): void => {
  for (let i = 0; i < count; i += 1) {
    const { p, n } = shape(ctx.rnd(), 0.03 + 0.94 * ctx.rnd());
    const a = 2 * Math.PI * ctx.rnd();
    const t0 = norm(perpendicular(n));
    const tangent = add(mul(t0, Math.cos(a)), mul(cross(n, t0), Math.sin(a)));
    const d = norm(add(tangent, mul(n, 0.25 + 0.35 * ctx.rnd())));
    const rect = ctx.rects[ctx.rnd() < 0.25 ? 1 : 0] as AtlasRect;
    const face = norm(add(n, mul(d, -0.3)));
    sprig(b, [add(p, mul(n, -0.01)), d, face], [rect, 0.09 + 0.07 * ctx.rnd()]);
  }
};

export const boxwood = async (): Promise<PlantPart[][]> => {
  const tex = await kit();
  const forms: readonly ((b: Builder) => { shape: Shape; count: number })[] = [
    (b) => (surface(b, ball(0.35), [10, 16]), { shape: ball(0.35), count: 520 }),
    (b) => (surface(b, cone(0.33, 1.15), [8, 16]), { shape: cone(0.33, 1.15), count: 700 }),
    (b) => ({ shape: block(b, [1.2, 0.5, 0.85]), count: 1100 }),
  ];
  return forms.map((form, v) => {
    const [hedge, leaves] = [builder(), builder()];
    const { shape, count } = form(hedge);
    sprigs(leaves, shape, count, { rects: tex.rects, rnd: random(1001 + v) });
    return [
      { material: tex.leaves, mesh: leaves },
      { material: tex.hedge, mesh: hedge },
    ];
  });
};
