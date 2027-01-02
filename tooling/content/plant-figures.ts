/**
 * The illustrated figures of the plants (M10.26, ADR-074): each variant drawn from above (plan),
 * from the side (sections) and at 35° (isometric) as patches of a few flat tones, taken from
 * the 3D model the author already made. The colour is not kept, only the number of the tone,
 * so the same drawing serves every style, stays sharp at any scale and prints as vectors.
 *
 * How: the model is photographed at the angle, leaves apart from the trunk; every leaf pixel
 * gets a light value (its slope to a high sun, how far it stands out, how high it is); the
 * light is blurred until a crown reads as tufts instead of loose leaves, and cut into four
 * bands with the same share of area; each band becomes polygons (contours.ts). The bands are
 * nested: the darkest is the whole silhouette and each lighter one lies over it, so no gap can
 * open between them.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  blurred,
  contours,
  inside,
  signedArea,
  simplified,
  type Field,
  type Ring,
} from "./contours.ts";
import { partsOf, type MaterialPart } from "./model-read.ts";
import { textureOf } from "./generators/plant-thumbs.ts";
import { canvasFitting, draw, type P3, type Surface, type View } from "./raster.ts";
import type { Pixels } from "./codecs.ts";

const MODELS = "packages/content/public/content/models";
const OUT = "packages/content/src/plant-figures.json";
/** Longer side of the photograph, in pixels. */
const SIZE = 420;
const ISO = Math.atan(1 / Math.SQRT2);

/** View space: x right, y up, z towards the viewer; the model stands on y = 0, front to +z. */
const VIEWS: Readonly<Record<"top" | "side" | "iso", View>> = {
  top: ([x, y, z]) => [x, -z, y],
  side: ([x, y, z]) => [x, y, z],
  iso: ([x, y, z]) => [
    x,
    y * Math.cos(ISO) - z * Math.sin(ISO),
    y * Math.sin(ISO) + z * Math.cos(ISO),
  ],
};

/**
 * How each species is read: blur of the outline and of the light (pixels), the smallest patch
 * kept and the simplification. Trees turn into tufts; big leaves stay leaves.
 */
interface Reading {
  readonly edge: number;
  readonly light: number;
  readonly patch: number;
  readonly tolerance: number;
  /** The share of leaves around a pixel that makes it part of the crown. */
  readonly cover: number;
}
const TUFTS: Reading = { edge: 5, light: 7, patch: 90, tolerance: 0.9, cover: 0.3 };
const LEAVES: Reading = { edge: 1, light: 2, patch: 26, tolerance: 0.75, cover: 0.42 };
const READINGS: Readonly<Record<string, Reading>> = {
  "coconut-palm": LEAVES,
  beccariophoenix: LEAVES,
  areca: LEAVES,
  licuala: LEAVES,
  ficus: TUFTS,
  tipuana: TUFTS,
  olive: { ...TUFTS, edge: 6, light: 8, cover: 0.24 },
  oak: TUFTS,
  pandanus: LEAVES,
  cordyline: LEAVES,
  boxwood: { ...TUFTS, edge: 2, light: 5, cover: 0.42 },
  banana: { ...LEAVES, light: 3 },
  guzmania: LEAVES,
  stachys: { ...LEAVES, light: 3 },
  "coconut-tall": LEAVES,
  "tropical-tree": TUFTS,
  "banana-tree": { ...LEAVES, light: 3 },
};
const FLOWERING: ReadonlySet<string> = new Set(["guzmania"]);

const SUN: P3 = [-0.42, 0.78, 0.46];
/** The shares of the crown over which each lighter band lies. */
const BANDS = [0.66, 0.36, 0.13] as const;
/** The most points one drawing may have. */
export const MAX_POINTS = 620;

type Family = "leaf" | "bark" | "flower";

interface Photo {
  readonly width: number;
  readonly height: number;
  readonly family: Uint8Array;
  readonly light: Float32Array;
  readonly depth: Float32Array;
  /** Pixels to metres of view space: the base's pixel and the metres of one pixel. */
  readonly origin: readonly [number, number];
  readonly metres: number;
}

const FAMILY = { leaf: 1, bark: 2, flower: 3 } as const;

const isBark = (name: string): boolean => /bark|trunk|stem|coconut$/.test(name);
const isRed = ([r, g, b]: P3): boolean => r > 0.28 && r > g * 1.35 && r > b * 1.2;

interface Leafy extends Surface {
  readonly bark: boolean;
}

const surfacesOf = async (
  parts: readonly MaterialPart[],
  images: Map<Uint8Array, Pixels>,
): Promise<Leafy[]> =>
  Promise.all(
    parts.map(async (part) => ({
      positions: part.positions,
      uvs: part.uvs,
      indices: part.indices,
      texture: await textureOf(part.material?.getBaseColorTexture()?.getImage(), images),
      cutout: part.material?.getAlphaMode() === "MASK",
      bark: isBark(part.material?.getName() ?? ""),
    })),
  );

const photograph = (surfaces: readonly Leafy[], view: View, flowering: boolean): Photo => {
  const canvas = canvasFitting(surfaces, view, SIZE);
  const count = canvas.width * canvas.height;
  const family = new Uint8Array(count);
  const light = new Float32Array(count);
  for (const s of surfaces)
    draw(canvas, s, view, (at, colour, n) => {
      const facing = n[2] < 0 ? -1 : 1;
      const lit = Math.max(0, facing * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]));
      const red = flowering && isRed(colour);
      const leafy = red ? FAMILY.flower : FAMILY.leaf;
      family[at] = s.bark ? FAMILY.bark : leafy;
      light[at] = 0.7 * lit + (0.5 * (colour[0] + colour[1] + colour[2])) / 3;
    });
  const base = canvas.project([0, 0, 0]);
  const unit = canvas.project([1, 0, 0]);
  return {
    width: canvas.width,
    height: canvas.height,
    family,
    light,
    depth: canvas.depth,
    origin: [base[0], base[1]],
    metres: 1 / (unit[0] - base[0]),
  };
};

const mask = (photo: Photo, family: Family): Field => ({
  width: photo.width,
  height: photo.height,
  values: Float32Array.from(photo.family, (f) => (f === FAMILY[family] ? 1 : 0)),
});

/** The mean of `value` around each pixel, counting only the pixels of the mask. */
const around = (values: Float32Array, cover: Field, radius: number): Float32Array => {
  const { width, height } = cover;
  const weighted = values.map((v, i) => v * (cover.values[i] ?? 0));
  const sum = blurred({ width, height, values: weighted }, radius).values;
  const weight = blurred(cover, radius).values;
  return sum.map((v, i) => v / Math.max(weight[i] ?? 0, 1e-4));
};

/** The light on the crown: slope, what stands out from its surroundings, and height. */
const crownLight = (photo: Photo, cover: Field, reading: Reading): Float32Array => {
  const depth = photo.depth.map((d) => (Number.isFinite(d) ? d : 0));
  const near = around(depth, cover, reading.light);
  const wide = around(depth, cover, reading.light * 6);
  const slope = around(photo.light, cover, reading.light);
  const relief = reading.light * 6 * photo.metres;
  return slope.map((s, i) => {
    const row = Math.floor(i / photo.width) / photo.height;
    const column = (i % photo.width) / photo.width;
    const out = Math.max(-1, Math.min(1, ((near[i] ?? 0) - (wide[i] ?? 0)) / relief));
    return s + 0.3 * out - 0.22 * row - 0.1 * column;
  });
};

/** The value that `share` of the covered pixels pass. */
const quantile = (values: Float32Array, cover: Field, share: number): number => {
  const covered = [...values].filter((_, i) => (cover.values[i] ?? 0) > 0).sort((a, b) => b - a);
  return covered[Math.floor(share * (covered.length - 1))] ?? Infinity;
};

/** A smoothed picture and the level its outline follows; outlined as finely as asked. */
interface Layer {
  readonly family: Family;
  readonly step: number;
  readonly field: Field;
  readonly level: number;
  readonly finer?: Partial<Reading>;
}

interface Band {
  readonly family: Family;
  readonly step: number;
  readonly rings: readonly Ring[];
}

const outlines = (field: Field, level: number, reading: Reading): Ring[] =>
  contours(field, level)
    .filter((ring) => Math.abs(signedArea(ring)) >= reading.patch)
    .map((ring) => simplified(ring, reading.tolerance))
    .filter((ring) => ring.length >= 3);

const leafLayers = (photo: Photo, reading: Reading, family: Family): Layer[] => {
  const cover = mask(photo, family);
  if (!cover.values.some((v) => v > 0)) return [];
  const smooth = blurred(cover, reading.edge);
  const light = crownLight(photo, cover, reading);
  const lighter = BANDS.map((share, k): Layer => {
    const level = quantile(light, cover, share);
    const lit = blurred(
      { ...cover, values: light.map((v, i) => (v >= level ? (smooth.values[i] ?? 0) : 0)) },
      Math.max(1, Math.round(reading.edge / 2)),
    );
    return { family, step: k + 1, field: lit, level: 0.44 };
  });
  return [{ family, step: 0, field: smooth, level: reading.cover }, ...lighter];
};

const barkLayer = (photo: Photo): Layer => ({
  family: "bark",
  step: 1,
  field: blurred(mask(photo, "bark"), 1),
  level: 0.4,
  finer: { patch: 20, tolerance: 0.7 },
});

/** An outer ring with its holes, as flat lists of whole numbers. */
export type FlatShape = readonly (readonly number[])[];

export interface FlatFigure {
  /** Millimetres of one unit. */
  readonly unit: number;
  /** Bands from the back to the front: family, tone (0 the darkest) and shapes. */
  readonly bands: readonly (readonly [Family, number, readonly FlatShape[]])[];
}

const shapesOf = (rings: readonly Ring[], flat: (ring: Ring) => number[]): FlatShape[] => {
  const sign = Math.sign(
    rings.reduce((best, r) => (Math.abs(signedArea(r)) > Math.abs(best) ? signedArea(r) : best), 0),
  );
  const outer = rings.filter((r) => Math.sign(signedArea(r)) === sign);
  const holes = rings.filter((r) => Math.sign(signedArea(r)) !== sign);
  return outer.map((ring) => [
    flat(ring),
    ...holes.filter((h) => inside(h[0] as Ring[number], ring)).map(flat),
  ]);
};

const pointsIn = (bands: readonly Band[]): number =>
  bands.reduce((sum, b) => sum + b.rings.reduce((n, r) => n + r.length, 0), 0);

const layersOf = (photo: Photo, reading: Reading): Layer[] => [
  barkLayer(photo),
  ...leafLayers(photo, reading, "leaf"),
  ...leafLayers(photo, reading, "flower"),
];

const read = (layers: readonly Layer[], reading: Reading): Band[] =>
  layers.map(({ family, step, field, level, finer }) => ({
    family,
    step,
    rings: outlines(field, level, { ...reading, ...finer }),
  }));

/** One drawing; read again more coarsely until it fits the limit of points. */
export const figureOf = (photo: Photo, first: Reading): FlatFigure => {
  let reading = first;
  const layers = layersOf(photo, first);
  let bands = read(layers, reading);
  while (pointsIn(bands) > MAX_POINTS) {
    reading = { ...reading, tolerance: reading.tolerance * 1.25, patch: reading.patch * 1.4 };
    bands = read(layers, reading);
  }
  const unit = Math.max(1, Math.round(photo.metres * 1000 * 0.5));
  const scale = (photo.metres * 1000) / unit;
  const [ox, oy] = photo.origin;
  const flat = (ring: Ring): number[] =>
    ring.flatMap(([x, y]) => [
      Math.round((x + 0.5 - ox) * scale),
      Math.round((oy - y - 0.5) * scale),
    ]);
  return {
    unit,
    bands: bands
      .filter((b) => b.rings.length > 0)
      .map(({ family, step, rings }) => [family, step, shapesOf(rings, flat)] as const),
  };
};

const finest = (node: Node): boolean => node.getName().endsWith("-lod0");

const figuresOfModel = async (id: string): Promise<unknown[]> => {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(readFileSync(join(MODELS, `${id}.glb`))));
  const images = new Map<Uint8Array, Pixels>();
  const nodes = doc.getRoot().getDefaultScene()?.listChildren().filter(finest) ?? [];
  const out: unknown[] = [];
  for (const node of nodes) {
    const surfaces = await surfacesOf(partsOf(node), images);
    const drawn = (["top", "side", "iso"] as const).map((angle) =>
      figureOf(photograph(surfaces, VIEWS[angle], FLOWERING.has(id)), READINGS[id] ?? LEAVES),
    );
    out.push({ top: drawn[0], side: drawn[1], iso: drawn[2] });
    console.log(
      `figure ${id} ${node.getName()}: ${drawn.map((d) => String(JSON.stringify(d).length)).join(" ")}`,
    );
  }
  return out;
};

/** Writes the figures of every plant, in the order of the list above. */
export const plantFigures = async (only: ReadonlySet<string> | undefined): Promise<void> => {
  for (const id of Object.keys(READINGS)) {
    if (only !== undefined && !only.has(id)) continue;
    const made = await figuresOfModel(id);
    // Read again each time: two runs of different species may be writing.
    const known = JSON.parse(readFileSync(OUT, "utf8")) as Record<string, unknown>;
    const all = { ...known, [id]: made };
    const sorted = Object.keys(READINGS).flatMap((k) => (k in all ? [[k, all[k]]] : []));
    writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(sorted) as object)}\n`);
  }
};
