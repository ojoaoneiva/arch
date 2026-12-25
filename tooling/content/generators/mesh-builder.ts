/**
 * Building blocks of the generated plants (M8): vectors, a seeded random generator, and a
 * mesh builder with the two shapes plants are made of.
 *
 * - A tube follows a path (a trunk, a stem, a frond's rachis). Each ring is drawn in a frame
 *   carried along the path ("parallel transport"): the frame turns only as much as the path
 *   bends, so the tube never twists.
 * - A strip is a narrow surface along a curve (a palm leaflet, a leaf blade): a row of quads,
 *   wide in the middle and pointed at the ends, bent by a droop.
 *
 * Metres, Y up (glTF). Faces are seen from both sides (the materials are double-sided).
 */
export type V3 = readonly [number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1));

/** A vector perpendicular to `a` (any one). */
export const perpendicular = (a: V3): V3 =>
  norm(Math.abs(a[1]) < 0.9 ? cross(a, [0, 1, 0]) : cross(a, [1, 0, 0]));

/** Mulberry32: a small seeded generator, the same plant for the same seed. */
export const random = (seed: number): (() => number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export interface Builder {
  readonly vertex: (p: V3, n: V3, u: number, v: number) => number;
  readonly triangle: (a: number, b: number, c: number) => void;
  readonly arrays: () => {
    positions: Float32Array;
    normals: Float32Array;
    uvs: Float32Array;
    indices: Uint32Array;
  };
}

export const builder = (): Builder => {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  return {
    vertex: (p, n, u, v) => {
      positions.push(...p);
      normals.push(...norm(n));
      uvs.push(u, v);
      return positions.length / 3 - 1;
    },
    triangle: (a, b, c) => {
      indices.push(a, b, c);
    },
    arrays: () => ({
      positions: Float32Array.from(positions),
      normals: Float32Array.from(normals),
      uvs: Float32Array.from(uvs),
      indices: Uint32Array.from(indices),
    }),
  };
};

/** How finely a tube is cut: `sides` around, `vRepeat` metres per texture along. */
export interface TubeGrain {
  readonly sides: number;
  readonly vRepeat: number;
}

/** A tube along `path`, `radius(t)` from 0 (start) to 1 (end). */
export const tube = (
  b: Builder,
  path: readonly V3[],
  radius: (t: number) => number,
  { sides, vRepeat }: TubeGrain,
): void => {
  let normal = perpendicular(norm(sub(path[1] ?? [0, 1, 0], path[0] ?? [0, 0, 0])));
  let length = 0;
  const rings: number[] = [];
  path.forEach((p, i) => {
    const next = path[Math.min(i + 1, path.length - 1)] as V3;
    const prev = path[Math.max(i - 1, 0)] as V3;
    const along = norm(sub(next, prev));
    normal = norm(sub(normal, mul(along, dot(normal, along))));
    const side = cross(along, normal);
    if (i > 0) length += Math.hypot(...sub(p, prev));
    const r = radius(i / (path.length - 1));
    for (let s = 0; s <= sides; s += 1) {
      const a = (2 * Math.PI * s) / sides;
      const out = add(mul(normal, Math.cos(a)), mul(side, Math.sin(a)));
      const index = b.vertex(add(p, mul(out, r)), out, s / sides, length / vRepeat);
      if (s === 0) rings.push(index);
    }
  });
  rings.forEach((b0, i) => {
    if (i === 0) return;
    const a0 = rings[i - 1] ?? 0;
    for (let s = 0; s < sides; s += 1) {
      b.triangle(a0 + s, a0 + s + 1, b0 + s + 1);
      b.triangle(a0 + s, b0 + s + 1, b0 + s);
    }
  });
};

export interface Strip {
  readonly from: V3;
  /** Direction along the strip (unit) and across it (unit, perpendicular). */
  readonly along: V3;
  readonly across: V3;
  readonly length: number;
  readonly width: number;
  /** Sideways (in metres) at position t of the strip: the droop. */
  readonly droop: (t: number) => V3;
  /** Width profile: 1 at the widest point. */
  readonly profile: (t: number) => number;
  readonly segments: number;
}

/** A strip of quads; texture coordinates u across (0 to 1), v along (0 to 1). */
export const strip = (b: Builder, s: Strip): void => {
  const face = norm(cross(s.along, s.across));
  let previous: [number, number] | undefined;
  for (let k = 0; k <= s.segments; k += 1) {
    const t = k / s.segments;
    const centre = add(add(s.from, mul(s.along, s.length * t)), s.droop(t));
    const half = (s.width * s.profile(t)) / 2;
    const left = b.vertex(sub(centre, mul(s.across, half)), face, 0, t);
    const right = b.vertex(add(centre, mul(s.across, half)), face, 1, t);
    if (previous !== undefined) {
      b.triangle(previous[0], previous[1], right);
      b.triangle(previous[0], right, left);
    }
    previous = [left, right];
  }
};

/** Pointed at both ends, widest a little before the middle (a leaflet). */
export const leafletProfile = (t: number): number => Math.max(0.05, Math.sin(Math.PI * t) ** 0.7);
