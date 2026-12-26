/**
 * Spreading plants (M8, ADR-062): one click of the Biblioteca tool sets down `count` copies of
 * a plant around the point, so a flower bed or a patch of grass is one gesture. The copies
 * follow a sunflower spiral: each one a golden angle (about 137.5°) round from the last, at a
 * radius growing with the square root of its order, which spreads them evenly with no rows.
 * The seed loosens the spiral a little, so two beds never look alike. The copies are elements
 * of the model like any other: plan and 3D show the same plants in the same places.
 */
import { vec2, type Vec2 } from "@grafita/core";

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const MODULUS = 2_147_483_647;

/** A repeatable stream of numbers in [0, 1) from a seed (the Park–Miller generator). */
export const stream = (seed: number): (() => number) => {
  let state = (Math.abs(Math.floor(seed)) % (MODULUS - 1)) + 1;
  return () => {
    state = (state * 48_271) % MODULUS;
    return (state - 1) / (MODULUS - 1);
  };
};

/** Where the copies of a plant `width` mm across go around `centre`; a single copy stays on it. */
export const spreadPositions = (
  centre: Vec2,
  count: number,
  width: number,
  seed: number,
): Vec2[] => {
  if (count <= 1) return [centre];
  const next = stream(seed);
  const spacing = Math.max(150, width) * 0.85;
  const start = next() * 2 * Math.PI;
  return Array.from({ length: count }, (_, i) => {
    const angle = start + i * GOLDEN_ANGLE + (next() - 0.5) * 0.6;
    const radius = spacing * Math.sqrt(i + 0.5) * (0.85 + 0.3 * next());
    return vec2(centre.x + radius * Math.cos(angle), centre.y + radius * Math.sin(angle));
  });
};
