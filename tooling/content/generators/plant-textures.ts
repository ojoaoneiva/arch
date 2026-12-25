/**
 * Textures of the generated plants (M8), drawn pixel by pixel: no image to licence.
 *
 * - Leaves: the blade's outline is the alpha channel (cut out in the shader), so a monstera's
 *   slits and holes stay sharp however close the camera comes; the colour darkens towards the
 *   edge and lightens along the midrib and the veins.
 * - Palm trunk: grey-brown with the rings old fronds leave, and a normal map from the same
 *   rings so they catch the light.
 *
 * Leaf space: u across the blade (0 to 1, the midrib at 0.5), v along it (0 at the stalk).
 */
import type { Pixels } from "../codecs.ts";

export type Rgb = readonly [number, number, number];

/** Smooth value noise in 0..1 (hashed lattice, bilinear with a smoothstep). */
export const noise = (x: number, y: number, seed = 0): number => {
  const hash = (i: number, j: number): number => {
    const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43_758.5453;
    return s - Math.floor(s);
  };
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - i, y - j];
  const [sx, sy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * sx;
  const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * sx;
  return top + (bottom - top) * sy;
};

/** How far inside the blade a point is (> 0 inside), from a leaf outline function. */
export type Outline = (u: number, v: number) => number;

export interface LeafLook {
  readonly base: Rgb;
  readonly vein: Rgb;
  /** Veins on each side of the midrib. */
  readonly veins: number;
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const leafColour = (u: number, v: number, inside: number, look: LeafLook): Rgb => {
  const across = Math.abs(u - 0.5);
  const midrib = Math.max(0, 1 - across / 0.012);
  // Side veins leave the midrib towards the tip, at an angle.
  const vein =
    Math.max(0, 1 - Math.abs((((v - across * 0.9) * look.veins) % 1) - 0.5) / 0.04) * 0.6;
  const edge = Math.min(1, inside / 0.05);
  const mottle = 0.9 + 0.2 * noise(u * 24, v * 24, 3);
  const colour = mix(look.base, look.vein, Math.min(1, midrib + vein * (1 - midrib)));
  return mix(mul3(colour, 0.78), colour, edge).map((c) => c * mottle) as unknown as Rgb;
};

const mul3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

/** A leaf texture: colour with the outline in alpha. */
export const leafPixels = (outline: Outline, look: LeafLook, size = 512): Pixels => {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const [u, v] = [(x + 0.5) / size, 1 - (y + 0.5) / size];
      const inside = outline(u, v);
      const at = (y * size + x) * 4;
      const colour = leafColour(u, v, Math.max(0, inside), look);
      data[at] = colour[0] * 255;
      data[at + 1] = colour[1] * 255;
      data[at + 2] = colour[2] * 255;
      // A soft edge one pixel wide, so the cut-out does not stair-step.
      data[at + 3] = Math.max(0, Math.min(1, 0.5 + inside * size * 0.5)) * 255;
    }
  return { width: size, height: size, data };
};

/** A flat colour image (a pot's glaze, a stem's green), lightly mottled. */
export const plainPixels = (colour: Rgb, size = 64, grain = 0.06): Pixels => {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const k = 1 - grain + 2 * grain * noise((i % size) / 6, Math.floor(i / size) / 6, 9);
    data.set([colour[0] * 255 * k, colour[1] * 255 * k, colour[2] * 255 * k, 255], i * 4);
  }
  return { width: size, height: size, data };
};

/** A palm trunk's rings: the height of the bark, 0 to 1 (v runs up the trunk). */
const ringHeight = (u: number, v: number, rings: number): number => {
  const wobble = 0.08 * noise(u * 6, v * 3, 5);
  const t = ((v + wobble) * rings) % 1;
  return Math.min(1, Math.abs(t - 0.5) * 2) ** 3 * 0.6 + 0.4 * noise(u * 40, v * 80, 6);
};

/** The trunk's colour and normal maps (square, `rings` rings per texture height). */
export const trunkPixels = (
  base: Rgb,
  rings: number,
  size = 256,
): { color: Pixels; normal: Pixels } => {
  const color = new Uint8ClampedArray(size * size * 4);
  const normal = new Uint8ClampedArray(size * size * 4);
  const h = (x: number, y: number): number => ringHeight(x / size, y / size, rings);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const at = (y * size + x) * 4;
      const height = h(x, y);
      const shade = 0.7 + 0.3 * (1 - height);
      color.set([base[0] * 255 * shade, base[1] * 255 * shade, base[2] * 255 * shade, 255], at);
      const [dx, dy] = [h(x + 1, y) - h(x - 1, y), h(x, y + 1) - h(x, y - 1)];
      const n = [-dx * 3, dy * 3, 1] as const;
      const length = Math.hypot(...n);
      normal.set([...n.map((c) => (c / length) * 127.5 + 127.5), 255], at);
    }
  return {
    color: { width: size, height: size, data: color },
    normal: { width: size, height: size, data: normal },
  };
};
