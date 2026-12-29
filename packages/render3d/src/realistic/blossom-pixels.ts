/**
 * The ipês' flowers (M8): a crown in bloom is a mass of trumpet-shaped flowers with hardly a
 * leaf. Each leaf card of the grown tree shows a small cluster of them instead of a leaf: five
 * rounded petals around a darker throat, drawn on a transparent square (alpha cuts them out).
 */
export const BLOSSOM_SIZE = 128;

/** A pseudo-random number in [0, 1) from an index: the same cluster every time. */
const hash = (i: number): number => {
  const x = Math.sin(i * 91.345 + 7.13) * 43_758.5453;
  return x - Math.floor(x);
};

/** How far inside a five-petal flower of radius `r` a point (dx, dy) from its centre is. */
const petals = (dx: number, dy: number, r: number, turn: number): number => {
  const angle = Math.atan2(dy, dx) + turn;
  const edge = r * (0.72 + 0.28 * Math.abs(Math.cos((5 * angle) / 2)));
  return edge - Math.hypot(dx, dy);
};

interface Flower {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly turn: number;
  readonly shade: number;
}

const FLOWERS: readonly Flower[] = Array.from({ length: 7 }, (_, i) => ({
  x: 0.25 + 0.5 * hash(i * 3),
  y: 0.25 + 0.5 * hash(i * 3 + 1),
  r: 0.16 + 0.06 * hash(i * 3 + 2),
  turn: hash(i + 40) * Math.PI,
  shade: 0.82 + 0.18 * hash(i + 60),
}));

/** RGBA pixels of a cluster of flowers of `color` (sRGB, 0 to 1). */
export const blossomPixels = (
  color: readonly [number, number, number],
): Uint8ClampedArray<ArrayBuffer> => {
  const n = BLOSSOM_SIZE;
  const data = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    const [u, v] = [((i % n) + 0.5) / n, (Math.floor(i / n) + 0.5) / n];
    for (const f of FLOWERS) {
      const inside = petals(u - f.x, v - f.y, f.r, f.turn);
      if (inside <= 0) continue;
      const throat = Math.max(0, 1 - Math.hypot(u - f.x, v - f.y) / (f.r * 0.35));
      const k = f.shade * (1 - 0.45 * throat) * (0.85 + 0.15 * Math.min(1, inside / 0.03));
      data.set([color[0] * 255 * k, color[1] * 255 * k, color[2] * 255 * k, 255], i * 4);
    }
  }
  return data;
};
