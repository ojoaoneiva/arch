/**
 * Leaf cards (M9), shared by every plant made from scans: a leaf is one narrow surface that
 * carries the whole scanned leaf, cut out by its alpha, so the detail comes from the image and
 * not from triangles.
 *
 * - `arc`: the midrib, out from a point along an azimuth and an elevation, sagging under its
 *   weight as a parabola (drop = sag × length × s², s from 0 at the base to 1 at the tip).
 * - `card`: rows along the midrib and a few columns across. Each side drops by `fold` per metre
 *   from the midrib, more towards the tip: an inverted V (palm leaflets, a banana leaf's halves).
 *   A negative fold is a channel (a bromeliad leaf). `roll` turns the card about the midrib.
 * - `fan`: a round leaf (a fan palm) as a square grid on a plane, cupped: it drops with the
 *   square of the distance from where the petiole meets it.
 *
 * Metres, Y up (glTF). Cards are seen from both sides (the leaf materials are double-sided).
 */
import type { AtlasRect } from "./frond-atlas.ts";
import { add, cross, mul, norm, sub, type Builder, type V3 } from "./mesh-builder.ts";

/** A unit vector out along `azimuth` (around Y) at `elevation` above the horizon. */
export const heading = (azimuth: number, elevation: number): V3 => [
  Math.cos(azimuth) * Math.cos(elevation),
  Math.sin(elevation),
  Math.sin(azimuth) * Math.cos(elevation),
];

/** The midrib from `start`, `rows` + 1 points. */
export const arc = (
  start: V3,
  [azimuth, elevation]: readonly [number, number],
  { length, sag, rows }: { length: number; sag: number; rows: number },
): V3[] => {
  const out = heading(azimuth, elevation);
  return Array.from({ length: rows + 1 }, (_, i) => {
    const s = i / rows;
    return add(add(start, mul(out, length * s)), [0, -sag * length * s * s, 0]);
  });
};

export interface CardSpec {
  readonly rect: AtlasRect;
  readonly width: number;
  readonly fold: number;
  readonly roll: number;
  /** Columns across (default 4). */
  readonly across?: number;
}

/** The direction across the card at a point of the midrib, level unless rolled. */
const sideAt = (along: V3, hint: V3, roll: number): V3 => {
  const level = cross(along, [0, 1, 0]);
  const flat = Math.hypot(...level) < 0.2 ? hint : norm(level);
  return norm(add(flat, mul(cross(flat, along), roll)));
};

/** The horizontal direction across a path that starts going `first` (for upright leaves). */
const hintOf = (path: readonly V3[]): V3 => {
  const d = sub(path[path.length - 1] ?? [0, 1, 0], path[0] ?? [0, 0, 0]);
  const h = Math.hypot(d[0], d[2]);
  return h < 1e-6 ? [1, 0, 0] : [-d[2] / h, 0, d[0] / h];
};

/** A card along `path` (base first): rect's bottom (v1) at the base, its top (v0) at the tip. */
export const card = (b: Builder, path: readonly V3[], spec: CardSpec): void => {
  const across = spec.across ?? 4;
  const hint = hintOf(path);
  const rows: number[] = [];
  path.forEach((p, i) => {
    const s = i / (path.length - 1);
    const along = norm(
      sub(path[Math.min(i + 1, path.length - 1)] as V3, path[Math.max(i - 1, 0)] as V3),
    );
    const side = sideAt(along, hint, spec.roll);
    const up = norm(cross(side, along));
    const v = spec.rect.v1 - s * (spec.rect.v1 - spec.rect.v0);
    for (let k = 0; k <= across; k += 1) {
      const x = (k / across - 0.5) * spec.width;
      const drop = spec.fold * (0.6 + 0.8 * s) * Math.abs(x);
      const n = norm(add(up, mul(side, x > 0 ? spec.fold : -spec.fold)));
      const u = spec.rect.u0 + (k / across) * (spec.rect.u1 - spec.rect.u0);
      const index = b.vertex(add(add(p, mul(side, x)), mul(up, -drop)), n, u, v);
      if (k === 0) rows.push(index);
    }
  });
  rows.forEach((c, i) => {
    if (i === 0) return;
    const a = rows[i - 1] ?? 0;
    for (let k = 0; k < across; k += 1) {
      b.triangle(a + k, a + k + 1, c + k + 1);
      b.triangle(a + k, c + k + 1, c + k);
    }
  });
};

export interface FanSpec {
  readonly rect: AtlasRect;
  /** Where the petiole meets the leaf, as a fraction of the rect (0,0 top left). */
  readonly centre: readonly [number, number];
  /** The leaf's width, metres. */
  readonly size: number;
  /** Drop per metre² away from the centre. */
  readonly cup: number;
}

/**
 * A round leaf whose petiole meets it at `at`: `up` is the image's up (away from the petiole
 * stub, which points back down the petiole), `normal` the side the leaf faces.
 */
export const fan = (
  b: Builder,
  { at, up, normal }: { at: V3; up: V3; normal: V3 },
  spec: FanSpec,
): void => {
  const n = 6;
  const right = norm(cross(up, normal));
  const [w, h] = [spec.size, spec.size / Math.max(0.2, spec.rect.aspect)];
  let first = -1;
  for (let j = 0; j <= n; j += 1)
    for (let i = 0; i <= n; i += 1) {
      const [fu, fv] = [i / n, j / n];
      const [x, y] = [(fu - spec.centre[0]) * w, (spec.centre[1] - fv) * h];
      const drop = spec.cup * (x * x + y * y);
      const p = add(add(add(at, mul(right, x)), mul(up, y)), mul(normal, -drop));
      const tilt = norm(add(normal, add(mul(right, 2 * spec.cup * x), mul(up, 2 * spec.cup * y))));
      const u = spec.rect.u0 + fu * (spec.rect.u1 - spec.rect.u0);
      const index = b.vertex(p, tilt, u, spec.rect.v0 + fv * (spec.rect.v1 - spec.rect.v0));
      if (first < 0) first = index;
    }
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) {
      const a = first + j * (n + 1) + i;
      b.triangle(a, a + 1, a + n + 2);
      b.triangle(a, a + n + 2, a + n + 1);
    }
};
