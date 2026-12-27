/**
 * Ground covers (M9): a lawn or a bed of moss as a material, not as models. A terrain of
 * 500 m² would need tens of millions of grass blades as geometry; seen from a person's
 * height, a texture with relief reads the same and costs one material. So the clumps of a
 * Poly Haven grass scan are photographed from above into one seamless square:
 *
 * 1. Clumps: each top node of the scan, its colour cut by the scan's alpha map; the dead
 *    (dry, flattened) clumps some scans include are left out, so a lawn reads green, and so
 *    are those the source skips (seed heads: a mown lawn has none, and from above their flat
 *    stars would cover the blades).
 * 2. Scatter: copies of the clumps at seeded places, turns and sizes, drawn until
 *    COVERED of the square shows grass, then a third more for depth; a copy crossing an edge
 *    is drawn again on the other side, so the square repeats without a seam.
 * 3. The software rasterizer draws them looking down; each pixel keeps its colour and the
 *    height of the blade it shows (the depth buffer).
 * 4. From the heights, softened over a few pixels (a blade's edge is a cliff the normal map
 *    cannot show): the normal map (slopes between neighbours, at most MAX_SLOPE, wrapped) and
 *    the occlusion (low pixels are deep in the grass, so darker). Grass is matte: roughness
 *    ROUGHNESS, not metal. Where no blade lands, the soil shows: the blades' colour, darker.
 */
import type { Document, Node } from "@gltf-transform/core";
import { fitWithin, type Pixels } from "./codecs.ts";
import { withAlpha } from "./polyhaven-alpha.ts";
import { canvasOver, draw, type Canvas, type P3, type Surface } from "./raster.ts";

const COVERED = 0.99;
const MAX_SLOPE = 0.7;
const SOFTEN = 2;
const ROUGHNESS = 0.88;
const SOIL = 0.42;
/** How strongly the slopes of the grass bend the normal (1 is the true slope). */
const RELIEF = 0.5;

export interface CoverMaps {
  readonly color: Pixels;
  readonly normal: Pixels;
  readonly orm: Pixels;
}

export interface Clump {
  readonly surfaces: Surface[];
  /** Half the clump's widest side, metres. */
  readonly radius: number;
}

const floats = (
  accessor: { getCount(): number; getElement(i: number, t: number[]): number[] },
  size: number,
): Float32Array => {
  const out = new Float32Array(accessor.getCount() * size);
  const element: number[] = [];
  for (let v = 0; v < accessor.getCount(); v += 1)
    out.set(accessor.getElement(v, element).slice(0, size), v * size);
  return out;
};

const radiusOf = (surfaces: readonly Surface[]): number => {
  let r = 0;
  for (const s of surfaces)
    for (let k = 0; k < s.positions.length; k += 3)
      r = Math.max(r, Math.abs(s.positions[k] ?? 0), Math.abs(s.positions[k + 2] ?? 0));
  return r;
};

const DEAD = /dead|dry|flattened/i;

type Primitive = ReturnType<NonNullable<ReturnType<Node["getMesh"]>>["listPrimitives"]>[number];

/** A primitive as a surface for the rasterizer, its colour cut by the alpha maps. */
const surfaceOf = async (
  primitive: Primitive,
  alphas: ReadonlyMap<string, Uint8Array>,
  textures: Map<string, Pixels | undefined>,
): Promise<Surface | undefined> => {
  const [position, uv, index, material] = [
    primitive.getAttribute("POSITION"),
    primitive.getAttribute("TEXCOORD_0"),
    primitive.getIndices(),
    primitive.getMaterial(),
  ];
  if (position === null || uv === null || index === null || material === null) return undefined;
  const name = material.getName();
  if (!textures.has(name)) textures.set(name, await withAlpha(material, alphas));
  return {
    positions: floats(position, 3),
    uvs: floats(uv, 2),
    indices: Uint32Array.from({ length: index.getCount() }, (_, i) => index.getScalar(i)),
    texture: textures.get(name),
    cutout: true,
  };
};

const living = (node: Node, skip: readonly string[]): boolean =>
  !DEAD.test(node.getName()) && !skip.some((s) => node.getName().includes(s));

/** Each living top node of the scan as a clump, centred where the scan put its origin. */
export const clumpsOf = async (
  doc: Document,
  alphas: ReadonlyMap<string, Uint8Array>,
  skip: readonly string[],
): Promise<Clump[]> => {
  const textures = new Map<string, Pixels | undefined>();
  const out: Clump[] = [];
  const nodes = doc.getRoot().getDefaultScene()?.listChildren() ?? [];
  for (const node of nodes.filter((n) => living(n, skip))) {
    const primitives = node.getMesh()?.listPrimitives() ?? [];
    const found = await Promise.all(primitives.map((p) => surfaceOf(p, alphas, textures)));
    const surfaces = found.flatMap((x) => x ?? []);
    if (surfaces.length > 0) out.push({ surfaces, radius: radiusOf(surfaces) });
  }
  return out;
};

/** A small seeded generator (mulberry32), so a cover bakes the same every time. */
const random = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Copy {
  readonly clump: Clump;
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly scale: number;
}

/** The next copy: a clump at a seeded place, turn and size. */
const copyOf = (clumps: readonly Clump[], size: number, next: () => number): Copy | undefined => {
  const clump = clumps[Math.floor(next() * clumps.length)];
  if (clump === undefined) return undefined;
  const scale = 0.85 + next() * 0.3;
  return { clump, x: next() * size, z: next() * size, turn: next() * Math.PI * 2, scale };
};

/** The offsets at which a copy is drawn: itself, and again across each edge it crosses. */
const wraps = (copy: Copy, size: number): [number, number][] => {
  const r = copy.clump.radius * copy.scale;
  const along = (v: number): number[] => [
    0,
    ...(v - r < 0 ? [size] : []),
    ...(v + r > size ? [-size] : []),
  ];
  return along(copy.x).flatMap((dx) => along(copy.z).map((dz): [number, number] => [dx, dz]));
};

/** Looking down: view x is the model's x, view y its z, and the height is the depth. */
const viewOf = (copy: Copy, [dx, dz]: [number, number]) => {
  const [c, s] = [Math.cos(copy.turn), Math.sin(copy.turn)];
  return ([x, y, z]: P3): P3 => [
    copy.x + dx + (x * c - z * s) * copy.scale,
    copy.z + dz + (x * s + z * c) * copy.scale,
    y * copy.scale,
  ];
};

interface Drawn {
  readonly canvas: Canvas;
  readonly colour: Float32Array;
}

const drawCopy = (drawn: Drawn, copy: Copy, size: number): void => {
  for (const offset of wraps(copy, size))
    for (const s of copy.clump.surfaces)
      draw(drawn.canvas, s, viewOf(copy, offset), (at, c, n) => {
        const lit = 0.82 + 0.18 * Math.abs(n[2]);
        drawn.colour.set([c[0] * lit, c[1] * lit, c[2] * lit], at * 3);
      });
};

const coveredShare = (depth: Float32Array): number => {
  let n = 0;
  for (const h of depth) if (Number.isFinite(h)) n += 1;
  return n / depth.length;
};

/** Copies drawn until COVERED of the square is grass, then a third more (at most 40 000). */
const drawCopies = (
  clumps: readonly Clump[],
  size: number,
  options: { pixels: number; seed: number },
): Drawn => {
  const next = random(options.seed);
  const canvas = canvasOver([0, size, 0, size], options.pixels, options.pixels);
  const drawn = { canvas, colour: new Float32Array(options.pixels * options.pixels * 3) };
  let [count, enough] = [0, Infinity];
  while (count < Math.min(enough, 40_000)) {
    const copy = copyOf(clumps, size, next);
    if (copy === undefined) break;
    drawCopy(drawn, copy, size);
    count += 1;
    if (enough === Infinity && count % 32 === 0 && coveredShare(canvas.depth) >= COVERED)
      enough = Math.ceil(count * 1.33);
  }
  return drawn;
};

/** The highest blade under which nearly all others lie (the 97th percentile), metres. */
const topOf = (depth: Float32Array): number => {
  const heights = [...depth].filter((h) => Number.isFinite(h)).sort((a, b) => a - b);
  return heights[Math.floor(heights.length * 0.97)] ?? 0.01;
};

/** The blades' mean colour: the soil under them is this, darker. */
const soilOf = (drawn: Drawn): P3 => {
  const sum = [0, 0, 0];
  let n = 0;
  drawn.canvas.depth.forEach((h, i) => {
    if (!Number.isFinite(h)) return;
    for (let k = 0; k < 3; k += 1) sum[k] = (sum[k] ?? 0) + (drawn.colour[i * 3 + k] ?? 0);
    n += 1;
  });
  return [0, 1, 2].map((k) => ((sum[k] ?? 0) / Math.max(1, n)) * SOIL) as unknown as P3;
};

const heightsOf = (depth: Float32Array): Float32Array =>
  depth.map((h) => (Number.isFinite(h) ? Math.max(0, h) : 0));

/** The heights averaged over a (2·SOFTEN + 1)² square, wrapped at the edges. */
const softened = (h: Float32Array, pixels: number): Float32Array => {
  const pass = (from: Float32Array, step: (i: number, k: number) => number): Float32Array =>
    from.map((_, i) => {
      let sum = 0;
      for (let k = -SOFTEN; k <= SOFTEN; k += 1) sum += from[step(i, k)] ?? 0;
      return sum / (2 * SOFTEN + 1);
    });
  const across = pass(h, (i, k) => i - (i % pixels) + (((i % pixels) + k + pixels) % pixels));
  return pass(across, (i, k) => (i + k * pixels + pixels * pixels) % (pixels * pixels));
};

const clampSlope = (v: number): number => Math.max(-MAX_SLOPE, Math.min(MAX_SLOPE, v));

/** The normal map (OpenGL: green up) from the heights' slopes, wrapped at the edges. */
const normalMap = (h: Float32Array, pixels: number, metresPerPixel: number): Pixels => {
  const data = new Uint8ClampedArray(pixels * pixels * 4);
  const at = (x: number, y: number): number =>
    h[((y + pixels) % pixels) * pixels + ((x + pixels) % pixels)] ?? 0;
  for (let y = 0; y < pixels; y += 1)
    for (let x = 0; x < pixels; x += 1) {
      const right = clampSlope(((at(x + 1, y) - at(x - 1, y)) / (2 * metresPerPixel)) * RELIEF);
      const up = clampSlope(((at(x, y - 1) - at(x, y + 1)) / (2 * metresPerPixel)) * RELIEF);
      const l = Math.hypot(right, up, 1);
      data.set(
        [((-right / l + 1) / 2) * 255, ((-up / l + 1) / 2) * 255, ((1 / l + 1) / 2) * 255, 255],
        (y * pixels + x) * 4,
      );
    }
  return { width: pixels, height: pixels, data };
};

/** Colour (soil where nothing landed, deep blades darker) and ORM (occlusion by height). */
const colourAndOrm = (drawn: Drawn, h: Float32Array, top: number): [Pixels, Pixels] => {
  const { width, height } = drawn.canvas;
  const soil = soilOf(drawn);
  const [colour, orm] = [
    new Uint8ClampedArray(width * height * 4),
    new Uint8ClampedArray(width * height * 4),
  ];
  for (let i = 0; i < width * height; i += 1) {
    const bare = !Number.isFinite(drawn.canvas.depth[i] ?? -Infinity);
    const deep = Math.min(1, (h[i] ?? 0) / top);
    const occlusion = 0.4 + 0.6 * deep;
    const c = bare ? soil : ([0, 1, 2].map((k) => drawn.colour[i * 3 + k] ?? 0) as unknown as P3);
    const shade = bare ? 1 : 0.7 + 0.3 * deep;
    colour.set([...c.map((v) => Math.min(255, v * shade * 255)), 255], i * 4);
    orm.set([occlusion * 255, ROUGHNESS * 255, 0, 255], i * 4);
  }
  return [
    { width, height, data: colour },
    { width, height, data: orm },
  ];
};

/** The cover's maps: a square `size` metres wide, drawn at twice `pixels` and halved. */
export const bakeCover = (
  clumps: readonly Clump[],
  options: { size: number; pixels: number; seed: number },
): CoverMaps => {
  const fine = options.pixels * 2;
  const drawn = drawCopies(clumps, options.size, { pixels: fine, seed: options.seed });
  const h = heightsOf(drawn.canvas.depth);
  const [colour, orm] = colourAndOrm(drawn, h, topOf(drawn.canvas.depth));
  return {
    color: fitWithin(colour, options.pixels),
    normal: fitWithin(normalMap(softened(h, fine), fine, options.size / fine), options.pixels / 2),
    orm: fitWithin(orm, options.pixels / 2),
  };
};
