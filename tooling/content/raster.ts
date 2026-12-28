/**
 * A small software rasterizer for the content pipeline (M9): thumbnails of plants, pictures of
 * leaf clusters for cluster cards, and the top view of a grass bed for a ground cover.
 *
 * A view turns model space (metres, Y up) into view space: x right, y up, z towards the
 * viewer. A canvas turns view space into pixels. Each triangle is filled pixel by pixel: the
 * pixel's depth is compared with the nearest drawn so far (a depth buffer), its texture
 * coordinates come from the corners' (barycentric weights), and a texel of a cut-out texture
 * under half opacity is skipped, as the GPU's alpha test does. What a drawn pixel becomes is
 * the caller's `ink`: lit colour, plain colour, normal or height.
 */
import type { Pixels } from "./codecs.ts";

export type P3 = readonly [number, number, number];

export interface Surface {
  readonly positions: Float32Array;
  readonly uvs: Float32Array | undefined;
  readonly indices: Uint32Array;
  readonly texture: Pixels | undefined;
  readonly cutout: boolean;
}

/** Model space to view space. */
export type View = (p: P3) => P3;

export interface Canvas {
  readonly width: number;
  readonly height: number;
  readonly depth: Float32Array;
  /** View space to pixels: x, y and depth (larger is nearer). */
  readonly project: (p: P3) => P3;
}

/** A drawn pixel: its index, the texel's colour (0 to 1), the face's view normal, its depth. */
export type Ink = (at: number, colour: P3, normal: P3, depth: number) => void;

/** The texture's colour at (u, v), repeating; undefined where a cut-out is transparent. */
export const sample = (s: Surface, u: number, v: number): P3 | undefined => {
  const t = s.texture;
  if (t === undefined) return [0.5, 0.5, 0.5];
  const x = Math.min(t.width - 1, Math.floor((((u % 1) + 1) % 1) * t.width));
  const y = Math.min(t.height - 1, Math.floor((((v % 1) + 1) % 1) * t.height));
  const i = (y * t.width + x) * 4;
  if (s.cutout && (t.data[i + 3] ?? 0) < 128) return undefined;
  return [(t.data[i] ?? 0) / 255, (t.data[i + 1] ?? 0) / 255, (t.data[i + 2] ?? 0) / 255];
};

const normalOf = (a: P3, b: P3, c: P3): P3 => {
  const [u, v] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
  ] as const;
  const n: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};

const vertex = (s: Surface, k: number): P3 => [
  s.positions[k * 3] ?? 0,
  s.positions[k * 3 + 1] ?? 0,
  s.positions[k * 3 + 2] ?? 0,
];

interface Triangle {
  readonly corners: readonly [number, number, number];
  readonly screen: readonly [P3, P3, P3];
  readonly normal: P3;
  readonly area: number;
}

/** The pixel rows and columns a triangle may cover, inside the canvas. */
const boundsOf = (canvas: Canvas, [a, b, c]: readonly [P3, P3, P3]): number[] => [
  Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
  Math.min(canvas.width - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
  Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
  Math.min(canvas.height - 1, Math.ceil(Math.max(a[1], b[1], c[1]))),
];

/** Barycentric weights of the pixel centre (x, y); undefined outside the triangle. */
const weights = (t: Triangle, x: number, y: number): P3 | undefined => {
  const [a, b, c] = t.screen;
  const [px, py] = [x + 0.5, y + 0.5];
  const wa = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / t.area;
  const wb = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / t.area;
  const wc = 1 - wa - wb;
  return wa < 0 || wb < 0 || wc < 0 ? undefined : [wa, wb, wc];
};

/** One pixel of a triangle: depth test, texture, ink. */
const plot = (
  canvas: Canvas,
  s: Surface,
  t: Triangle,
  p: { at: number; w: P3; ink: Ink },
): void => {
  const [a, b, c] = t.screen;
  const depth = p.w[0] * a[2] + p.w[1] * b[2] + p.w[2] * c[2];
  if (depth <= (canvas.depth[p.at] ?? Infinity)) return;
  const uv = (k: number): number =>
    t.corners.reduce((sum, v, i) => sum + (p.w[i] ?? 0) * (s.uvs?.[v * 2 + k] ?? 0), 0);
  const colour = sample(s, uv(0), uv(1));
  if (colour === undefined) return;
  canvas.depth.set([depth], p.at);
  p.ink(p.at, colour, t.normal, depth);
};

/** Fills one triangle's covered pixels, nearest first, cut-outs skipped. */
const fill = (canvas: Canvas, s: Surface, t: Triangle, ink: Ink): void => {
  const [x0, x1, y0, y1] = boundsOf(canvas, t.screen) as [number, number, number, number];
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1) {
      const w = weights(t, x, y);
      if (w !== undefined) plot(canvas, s, t, { at: y * canvas.width + x, w, ink });
    }
};

/** Draws every triangle of a surface, seen through `view`, with `ink`. */
export const draw = (canvas: Canvas, s: Surface, view: View, ink: Ink): void => {
  for (let k = 0; k + 2 < s.indices.length; k += 3) {
    const corners = [s.indices[k] ?? 0, s.indices[k + 1] ?? 0, s.indices[k + 2] ?? 0] as const;
    const inView = corners.map((v) => view(vertex(s, v))) as unknown as [P3, P3, P3];
    const screen = inView.map(canvas.project) as unknown as [P3, P3, P3];
    const [a, b, c] = screen;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    fill(canvas, s, { corners, screen, normal: normalOf(...inView), area }, ink);
  }
};

const extent = (values: readonly number[]): [number, number] =>
  values.reduce<[number, number]>(
    ([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)],
    [Infinity, -Infinity],
  );

/** A square canvas whose view fits every surface, with a small margin. */
export const canvasFitting = (surfaces: readonly Surface[], view: View, size: number): Canvas => {
  const [xs, ys]: [number[], number[]] = [[], []];
  for (const s of surfaces)
    for (let k = 0; k < s.positions.length / 3; k += 1) {
      const [x, y] = view(vertex(s, k));
      xs.push(x);
      ys.push(y);
    }
  const [[x0, x1], [y0, y1]] = [extent(xs), extent(ys)];
  const k = (size * 0.92) / (Math.max(x1 - x0, y1 - y0) || 1);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return {
    width: size,
    height: size,
    depth: new Float32Array(size * size).fill(-Infinity),
    project: ([x, y, z]) => [size / 2 + (x - cx) * k, size / 2 - (y - cy) * k, z],
  };
};

/** A canvas showing the view-space rectangle [x0, x1] × [y0, y1]. */
export const canvasOver = (
  [x0, x1, y0, y1]: readonly [number, number, number, number],
  width: number,
  height: number,
): Canvas => ({
  width,
  height,
  depth: new Float32Array(width * height).fill(-Infinity),
  project: ([x, y, z]) => [((x - x0) / (x1 - x0)) * width, ((y1 - y) / (y1 - y0)) * height, z],
});

const UV_CANVAS = (size: number): Canvas => canvasOver([0, 1, 1, 0], size, size);

/** Marks one texture-space triangle's pixels, and the pixels of its corners (slivers). */
const markTriangle = (mask: Uint8Array, canvas: Canvas, screen: readonly [P3, P3, P3]): void => {
  for (const p of screen) {
    const [x, y] = [Math.floor(p[0]), Math.floor(p[1])];
    if (x >= 0 && y >= 0 && x < canvas.width && y < canvas.height)
      mask.set([1], y * canvas.width + x);
  }
  const [a, b, c] = screen;
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.abs(area) < 1e-12) return;
  const t: Triangle = { corners: [0, 1, 2], screen, normal: [0, 0, 1], area };
  const [x0, x1, y0, y1] = boundsOf(canvas, screen) as [number, number, number, number];
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1)
      if (weights(t, x, y) !== undefined) mask.set([1], y * canvas.width + x);
};

/** Fills the texture-space triangles of `uvs` into a `size` × `size` mask (1 where covered). */
export const fillUv = (
  mask: Uint8Array,
  size: number,
  uvs: Float32Array,
  indices: Uint32Array,
): void => {
  const canvas = UV_CANVAS(size);
  const corner = (v: number): P3 => canvas.project([uvs[v * 2] ?? 0, uvs[v * 2 + 1] ?? 0, 0]);
  for (let k = 0; k + 2 < indices.length; k += 3)
    markTriangle(mask, canvas, [
      corner(indices[k] ?? 0),
      corner(indices[k + 1] ?? 0),
      corner(indices[k + 2] ?? 0),
    ]);
};
