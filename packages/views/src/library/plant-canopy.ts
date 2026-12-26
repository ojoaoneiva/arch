/**
 * A plant's canopy seen from above (M5C.17, M8): a circle whose radius waves in lobes, jittered
 * by the seed, so a row of the same plant reads as plants that differ a little.
 */
import { vec2, type Vec2 } from "@grafita/core";

const LOBES = 9;
const POINTS = 54;

/** A pseudo-random number in [0, 1) from the seed and an index: the same plant every time. */
const noise = (seed: number, i: number): number => {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43_758.5453;
  return x - Math.floor(x);
};

export interface Canopy {
  readonly position: Vec2;
  readonly rotation: number;
  /** Diameter, in mm. */
  readonly canopy: number;
  readonly seed: number;
}

/** The canopy outline, `POINTS` points around. */
export const canopyRing = (p: Canopy): Vec2[] => {
  const r = p.canopy / 2;
  return Array.from({ length: POINTS }, (_, i) => {
    const t = p.rotation + (2 * Math.PI * i) / POINTS;
    const wave = 0.9 + 0.1 * Math.abs(Math.cos((LOBES * (t - p.rotation)) / 2));
    const k = wave * (0.95 + 0.05 * noise(p.seed, i % LOBES));
    return vec2(p.position.x + r * k * Math.cos(t), p.position.y + r * k * Math.sin(t));
  });
};
