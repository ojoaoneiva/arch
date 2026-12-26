/**
 * Thumbnails of generated plants (M9): each variant drawn by a small software rasterizer, so
 * the Figuras picker shows what each one looks like. Runs in Node on the generated document,
 * before the model step reduces it.
 *
 * The view looks at the plant from the front, turned 30° and a little from above, fitted to
 * the image. Each triangle is filled pixel by pixel: the pixel's depth is compared with the
 * nearest drawn so far (a depth buffer), its texture coordinates are interpolated from the
 * corners (barycentric weights), and a pixel of a cut-out texture under half opacity is
 * skipped, as the GPU's alpha test does. Light: a sun from the upper left plus sky light.
 * Drawn at twice the size and halved, for smooth edges.
 */
import type { Document, Primitive } from "@gltf-transform/core";
import { decodeImage, fitWithin, type Pixels } from "../codecs.ts";

type P3 = readonly [number, number, number];

const [TURN, TILT] = [(30 * Math.PI) / 180, (12 * Math.PI) / 180];
const SUN: P3 = [-0.45, 0.75, 0.48];

interface Surface {
  readonly positions: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
  readonly texture: Pixels | undefined;
  readonly cutout: boolean;
}

/** View space: x right, y up, z towards the viewer. */
const toView = ([x, y, z]: P3): P3 => {
  const [rx, rz] = [
    x * Math.cos(TURN) - z * Math.sin(TURN),
    x * Math.sin(TURN) + z * Math.cos(TURN),
  ];
  return [rx, y * Math.cos(TILT) - rz * Math.sin(TILT), y * Math.sin(TILT) + rz * Math.cos(TILT)];
};

type Accessor = NonNullable<ReturnType<Primitive["getAttribute"]>>;

/** An accessor's numbers, `size` per element (the generated plants keep plain floats). */
const numbers = (accessor: Accessor, size: number): Float32Array => {
  const out = new Float32Array(accessor.getCount() * size);
  const element: number[] = [];
  for (let v = 0; v < accessor.getCount(); v += 1)
    out.set(accessor.getElement(v, element).slice(0, size), v * size);
  return out;
};

/** The decoded colour texture of a material, decoded once per image. */
const textureOf = async (
  primitive: Primitive,
  images: Map<Uint8Array, Pixels>,
): Promise<Pixels | undefined> => {
  const image = primitive.getMaterial()?.getBaseColorTexture()?.getImage() ?? undefined;
  if (image === undefined) return undefined;
  const known = images.get(image) ?? (await decodeImage(image));
  images.set(image, known);
  return known;
};

const surfaceOf = async (
  primitive: Primitive,
  images: Map<Uint8Array, Pixels>,
): Promise<Surface | undefined> => {
  const [position, uv, index] = [
    primitive.getAttribute("POSITION"),
    primitive.getAttribute("TEXCOORD_0"),
    primitive.getIndices(),
  ];
  if (position === null || uv === null || index === null) return undefined;
  return {
    positions: numbers(position, 3),
    uvs: numbers(uv, 2),
    indices: Uint32Array.from({ length: index.getCount() }, (_, i) => index.getScalar(i)),
    texture: await textureOf(primitive, images),
    cutout: primitive.getMaterial()?.getAlphaMode() === "MASK",
  };
};

/** The texture's colour at (u, v), repeating; undefined where a cut-out is transparent. */
const sample = (s: Surface, u: number, v: number): P3 | undefined => {
  const t = s.texture;
  if (t === undefined) return [0.5, 0.5, 0.5];
  const x = Math.floor((((u % 1) + 1) % 1) * t.width);
  const y = Math.floor((((v % 1) + 1) % 1) * t.height);
  const i = (y * t.width + x) * 4;
  if (s.cutout && (t.data[i + 3] ?? 0) < 128) return undefined;
  return [(t.data[i] ?? 0) / 255, (t.data[i + 1] ?? 0) / 255, (t.data[i + 2] ?? 0) / 255];
};

interface Canvas {
  readonly size: number;
  readonly colour: Uint8ClampedArray;
  readonly depth: Float32Array;
  /** Model space to pixels: x, y and depth. */
  readonly project: (p: P3) => P3;
}

/** Sun and sky on a two-sided face with view-space normal `n`. */
const shade = (n: P3): number => {
  const facing = n[2] < 0 ? -1 : 1;
  const lit = Math.max(0, facing * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]));
  return 0.5 + 0.6 * lit;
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

/** Fills one triangle's covered pixels, nearest first, cut-outs skipped. */
const fill = (canvas: Canvas, s: Surface, corners: readonly [number, number, number]): void => {
  const view = corners.map((k) => toView(vertex(s, k))) as unknown as [P3, P3, P3];
  const [a, b, c] = view.map(canvas.project) as [P3, P3, P3];
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.abs(area) < 1e-9) return;
  const light = shade(normalOf(...view));
  const [x0, x1] = [
    Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
    Math.min(canvas.size - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
  ];
  const [y0, y1] = [
    Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
    Math.min(canvas.size - 1, Math.ceil(Math.max(a[1], b[1], c[1]))),
  ];
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1) {
      const [px, py] = [x + 0.5, y + 0.5];
      const wa = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
      const wb = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
      const wc = 1 - wa - wb;
      if (wa < 0 || wb < 0 || wc < 0) continue;
      plot(canvas, s, {
        at: y * canvas.size + x,
        w: [wa, wb, wc],
        corners,
        depth: wa * a[2] + wb * b[2] + wc * c[2],
        light,
      });
    }
};

/** One pixel of a triangle: depth test, texture, light. */
const plot = (
  canvas: Canvas,
  s: Surface,
  p: { at: number; w: P3; corners: readonly number[]; depth: number; light: number },
): void => {
  if (p.depth <= (canvas.depth[p.at] ?? Infinity)) return;
  const uv = (c: number): number =>
    p.corners.reduce((sum, k, i) => sum + (p.w[i] ?? 0) * (s.uvs[k * 2 + c] ?? 0), 0);
  const colour = sample(s, uv(0), uv(1));
  if (colour === undefined) return;
  canvas.depth.set([p.depth], p.at);
  canvas.colour.set([...colour.map((c) => Math.min(255, c * p.light * 255)), 255], p.at * 4);
};

/** Every vertex in view space, x and y (the depth does not frame the picture). */
const viewXY = (surfaces: readonly Surface[]): { xs: number[]; ys: number[] } => {
  const [xs, ys]: [number[], number[]] = [[], []];
  for (const s of surfaces)
    for (let k = 0; k < s.positions.length / 3; k += 1) {
      const [x, y] = toView(vertex(s, k));
      xs.push(x);
      ys.push(y);
    }
  return { xs, ys };
};

const extent = (values: readonly number[]): [number, number] =>
  values.reduce<[number, number]>(
    ([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)],
    [Infinity, -Infinity],
  );

/** A canvas whose view fits every surface, with a small margin. */
const canvasFor = (surfaces: readonly Surface[], size: number): Canvas => {
  const { xs, ys } = viewXY(surfaces);
  const [[x0, x1], [y0, y1]] = [extent(xs), extent(ys)];
  const k = (size * 0.92) / (Math.max(x1 - x0, y1 - y0) || 1);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return {
    size,
    colour: new Uint8ClampedArray(size * size * 4),
    depth: new Float32Array(size * size).fill(-Infinity),
    project: ([x, y, z]) => [size / 2 + (x - cx) * k, size / 2 - (y - cy) * k, z],
  };
};

/** Draws every triangle of the surfaces into a canvas twice `size`, then halves it. */
const picture = (surfaces: readonly Surface[], size: number): Pixels => {
  const canvas = canvasFor(surfaces, size * 2);
  for (const s of surfaces)
    for (let t = 0; t + 2 < s.indices.length; t += 3)
      fill(canvas, s, [s.indices[t] ?? 0, s.indices[t + 1] ?? 0, s.indices[t + 2] ?? 0]);
  return fitWithin({ width: size * 2, height: size * 2, data: canvas.colour }, size);
};

/** One thumbnail per top node (variant) of a generated plant document, `size` pixels. */
export const plantThumbs = async (doc: Document, size = 256): Promise<Pixels[]> => {
  const images = new Map<Uint8Array, Pixels>();
  const nodes = doc.getRoot().getDefaultScene()?.listChildren() ?? [];
  const out: Pixels[] = [];
  for (const node of nodes) {
    const primitives = node.getMesh()?.listPrimitives() ?? [];
    const surfaces = await Promise.all(primitives.map((p) => surfaceOf(p, images)));
    out.push(
      picture(
        surfaces.flatMap((s) => s ?? []),
        size,
      ),
    );
  }
  return out;
};
