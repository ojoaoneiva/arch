/**
 * Rosettes of leaf cards (M9): the leaves of a banana, a ti plant, a screwpine's branch tip, a
 * bromeliad or a lamb's ear, all leaving one point around a golden-angle spiral (137.5°).
 *
 * A leaf's age runs from 0 (the youngest, in the middle) to 1 (the oldest, outside): its
 * elevation goes from `rise[0]` to `rise[1]`, its sag from `sag[0]` to `sag[1]` and its length
 * grows over the first half of the ages, so the youngest stand up short and the oldest spread
 * and bend. Dry leaves hang under the rosette, or lie on the ground. Each leaf is one card (leaf-card.ts).
 *
 * Metres, Y up (glTF).
 */
import type { AtlasRect } from "./frond-atlas.ts";
import { arc, card } from "./leaf-card.ts";
import { add, sub, type Builder, type V3 } from "./mesh-builder.ts";

const GOLDEN = (137.5 * Math.PI) / 180;

export interface RosetteSpec {
  readonly at: V3;
  readonly leaves: number;
  /** Length of the youngest and of a full-grown leaf, metres. */
  readonly length: readonly [number, number];
  readonly rise: readonly [number, number];
  readonly sag: readonly [number, number];
  /** Fold along the midrib (negative: a channel). */
  readonly fold: number;
  /** Card width over the scan's width at that length. */
  readonly width: number;
  /** The scan of a leaf of age `age` (0..1), from a random number. */
  readonly scan: (age: number, r: number) => AtlasRect;
  readonly rows?: number;
  readonly across?: number;
  /**
   * Dry leaves: how many, their scan and length, and their elevation (default hanging down; on
   * the ground for a plant without a stem).
   */
  readonly dry?: {
    readonly count: number;
    readonly scan: AtlasRect;
    readonly length: number;
    readonly rise?: number;
  };
  /** Rotates the spiral, radians. */
  readonly turn?: number;
}

/** The length along a path. */
export const lengthOf = (path: readonly V3[]): number =>
  path.reduce((n, p, k) => (k === 0 ? 0 : n + Math.hypot(...sub(p, path[k - 1] as V3))), 0);

/** Elevation, azimuth and path of leaf `i`. */
const leafPath = (spec: RosetteSpec, i: number, rnd: () => number): { path: V3[]; age: number } => {
  const age = spec.leaves <= 1 ? 1 : i / (spec.leaves - 1);
  const grown = Math.min(1, 0.35 + age * 1.3);
  const length = (spec.length[0] + (spec.length[1] - spec.length[0]) * grown) * (0.9 + 0.2 * rnd());
  const elevation = spec.rise[0] + (spec.rise[1] - spec.rise[0]) * age + 0.15 * (rnd() - 0.5);
  const sag = spec.sag[0] + (spec.sag[1] - spec.sag[0]) * age;
  const azimuth = (spec.turn ?? 0) + i * GOLDEN + 0.25 * (rnd() - 0.5);
  return { path: arc(spec.at, [azimuth, elevation], { length, sag, rows: spec.rows ?? 8 }), age };
};

/** One rosette into `b`, the youngest leaf first. */
export const rosette = (b: Builder, spec: RosetteSpec, rnd: () => number): void => {
  for (let i = 0; i < spec.leaves; i += 1) {
    const { path, age } = leafPath(spec, i, rnd);
    const rect = spec.scan(age, rnd());
    const reach = lengthOf(path);
    card(b, path, {
      rect,
      width: reach * rect.aspect * spec.width,
      fold: spec.fold * (0.8 + 0.4 * rnd()),
      roll: 0.3 * (rnd() - 0.5),
      across: spec.across ?? 2,
    });
  }
  const dry = spec.dry;
  if (dry === undefined) return;
  for (let i = 0; i < dry.count; i += 1) {
    const length = dry.length * (0.8 + 0.3 * rnd());
    const path = arc(
      add(spec.at, [0, -0.04, 0]),
      [
        i * GOLDEN + 1.3 + rnd(),
        (dry.rise ?? -1.2) - 0.25 * rnd() * (dry.rise === undefined ? 1 : 0.2),
      ],
      { length, sag: 0.05, rows: 4 },
    );
    card(b, path, {
      rect: dry.scan,
      width: length * dry.scan.aspect * spec.width * 0.8,
      fold: 0.3,
      roll: 0.4 * (rnd() - 0.5),
      across: 1,
    });
  }
};
