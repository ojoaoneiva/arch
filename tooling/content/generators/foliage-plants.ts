/**
 * Generated foliage plants in pots (M8): monstera (costela-de-adão), heart-leaf philodendron
 * and lacy tree philodendron (imbé).
 *
 * Each leaf is a blade (a surface folded a little along the midrib and arched under its own
 * weight) on a petiole (a thin tube rising from the soil). The blade's shape — the monstera's
 * slits and holes, the imbé's deep lobes — is cut by the texture's alpha, so the geometry
 * stays light. Leaves leave the centre around a golden-angle spiral; the pot is a lathe (a
 * profile turned around the vertical axis) with soil just below its rim.
 */
import { add, builder, mul, norm, random, tube, type Builder, type V3 } from "./mesh-builder.ts";
import { leafPixels, plainPixels, type Outline, type Rgb } from "./plant-textures.ts";
import type { MaterialSpec, PlantPart } from "./plant-document.ts";

const GOLDEN = (137.5 * Math.PI) / 180;

/** Half-width of a heart-shaped blade at v (0 at the stalk, 1 at the tip), in leaf space. */
const heartWidth = (v: number): number =>
  v < 0.38
    ? 0.48 * Math.sqrt(Math.max(0, 1 - ((0.38 - v) / 0.38) ** 2))
    : 0.48 * Math.max(0, 1 - (v - 0.38) / 0.62) ** 0.8;

/** The notch between the two basal lobes, where the petiole joins. */
const notch = (u: number, v: number): number => Math.abs(u - 0.5) - 0.1 * Math.max(0, 1 - v / 0.14);

const heart: Outline = (u, v) => Math.min(heartWidth(v) - Math.abs(u - 0.5), notch(u, v));

/** Distance to the nearest gap between side veins (0.5 between two gaps), `count` per blade. */
const veinGap = (u: number, v: number, count: number): number => {
  const t = (v - Math.abs(u - 0.5) * 0.7) * count;
  return Math.abs(t - Math.floor(t) - 0.5);
};

/** Monstera: slits from the edge towards the midrib, and holes near the midrib between them. */
const monstera: Outline = (u, v) => {
  const base = heart(u, v);
  const w = heartWidth(v);
  const a = w > 0 ? Math.abs(u - 0.5) / w : 1;
  const gap = veinGap(u, v, 9);
  const slit = a > 0.42 && v > 0.12 && v < 0.9 ? (gap - 0.04) / 9 : 1;
  const hole =
    a > 0.14 && a < 0.3 && v > 0.2 && v < 0.75 ? Math.hypot(gap / 0.06, (a - 0.22) / 0.07) - 1 : 1;
  return Math.min(base, slit, hole * 0.01);
};

/** Imbé: lobes cut deep towards the midrib, with rounded ends. */
const lobed: Outline = (u, v) => {
  const base = heart(u, v);
  const w = heartWidth(v);
  const a = w > 0 ? Math.abs(u - 0.5) / w : 1;
  const gap = veinGap(u, v, 7);
  const cut = a > 0.28 && v > 0.08 && v < 0.93 ? (gap - 0.17) / 7 : 1;
  return Math.min(base, cut);
};

export interface FoliageSpec {
  readonly outline: Outline;
  readonly leaf: Rgb;
  readonly veins: number;
  readonly leaves: number;
  /** Blade length range (m); width is `aspect` × length. */
  readonly length: readonly [number, number];
  readonly aspect: number;
  /** Petiole length range (m) and how far the leaves lean out (0 upright, 1 flat). */
  readonly petiole: readonly [number, number];
  readonly spread: number;
  readonly pot: { readonly radius: number; readonly height: number; readonly colour: Rgb };
}

/** A blade: two columns of quads, folded along the midrib, arched towards the tip. */
const blade = (
  b: Builder,
  from: V3,
  along: V3,
  [length, width]: readonly [number, number],
): void => {
  const side = norm([-along[2], 0, along[0]]);
  const up = norm(add([0, 1, 0], mul(along, -along[1])));
  const rows: number[][] = [];
  for (let k = 0; k <= 8; k += 1) {
    const t = k / 8;
    const centre = add(add(from, mul(along, length * t)), [0, -length * 0.45 * t * t, 0]);
    const fold = mul(up, -width * 0.12);
    rows.push([
      b.vertex(add(add(centre, mul(side, -width / 2)), fold), up, 0, 1 - t),
      b.vertex(centre, up, 0.5, 1 - t),
      b.vertex(add(add(centre, mul(side, width / 2)), fold), up, 1, 1 - t),
    ]);
    const [prev, row] = [rows[k - 1], rows[k] as number[]];
    if (prev === undefined) continue;
    for (const c of [0, 1]) {
      b.triangle(prev[c] as number, prev[c + 1] as number, row[c + 1] as number);
      b.triangle(prev[c] as number, row[c + 1] as number, row[c] as number);
    }
  }
};

/** A lathe pot (tapered, with a rolled rim) and the soil disc just below the rim. */
const pot = (spec: FoliageSpec["pot"]): { pot: Builder; soil: Builder } => {
  const [shell, soil] = [builder(), builder()];
  const { radius: r, height: h } = spec;
  const path: V3[] = Array.from({ length: 9 }, (_, i) => [0, (h * i) / 8, 0]);
  tube(shell, path, (t) => (t > 0.9 ? r * 1.06 : r * (0.72 + 0.28 * t)), { sides: 24, vRepeat: 1 });
  tube(
    soil,
    [
      [0, h * 0.93, 0],
      [0, h * 0.94, 0],
    ],
    (t) => r * 0.98 * (1 - t),
    { sides: 24, vRepeat: 1 },
  );
  return { pot: shell, soil };
};

/** The leaves and their stems, each leaf on a petiole from the soil, turning by the golden angle. */
const foliage = (spec: FoliageSpec, seed: number): { leaves: Builder; stems: Builder } => {
  const rnd = random(seed);
  const [leaves, stems] = [builder(), builder()];
  const top = spec.pot.height * 0.94;
  for (let i = 0; i < spec.leaves; i += 1) {
    const age = i / spec.leaves;
    const azimuth = i * GOLDEN + 0.3 * rnd();
    const out: V3 = [Math.cos(azimuth), 0, Math.sin(azimuth)];
    const petiole =
      spec.petiole[0] + (spec.petiole[1] - spec.petiole[0]) * (0.4 + 0.6 * rnd()) * (1 - 0.3 * age);
    const lean = spec.spread * (0.4 + 0.6 * age);
    const path: V3[] = Array.from({ length: 9 }, (_, k) => {
      const s = k / 8;
      return add(
        [0, top, 0],
        add(mul(out, petiole * lean * s * s), [0, petiole * (1 - 0.5 * lean * s) * s, 0]),
      );
    });
    tube(stems, path, () => 0.004 + 0.012 * (petiole / 1.2), { sides: 5, vRepeat: 1 });
    const length = spec.length[0] + (spec.length[1] - spec.length[0]) * rnd();
    const tip = path[path.length - 1] as V3;
    const along = norm(add(out, [0, 0.25 - 0.5 * lean, 0]));
    blade(leaves, tip, along, [length, length * spec.aspect]);
  }
  return { leaves, stems };
};

export const foliagePlant = (name: string, spec: FoliageSpec, seed: number): PlantPart[] => {
  const { leaves, stems } = foliage(spec, seed);
  const { pot: shell, soil } = pot(spec.pot);
  const leafMaterial: MaterialSpec = {
    name: `${name}-leaf`,
    color: leafPixels(spec.outline, {
      base: spec.leaf,
      vein: [spec.leaf[0] * 1.3, spec.leaf[1] * 1.25, spec.leaf[2] * 1.2],
      veins: spec.veins,
    }),
    roughness: 0.42,
    cutout: true,
  };
  return [
    { material: leafMaterial, mesh: leaves },
    {
      material: {
        name: `${name}-stem`,
        color: plainPixels([spec.leaf[0] * 1.2, spec.leaf[1] * 1.1, spec.leaf[2]]),
        roughness: 0.5,
      },
      mesh: stems,
    },
    {
      material: {
        name: `pot-${spec.pot.colour.join("-")}`,
        color: plainPixels(spec.pot.colour, 64, 0.04),
        roughness: 0.55,
      },
      mesh: shell,
    },
    {
      material: { name: "soil", color: plainPixels([0.2, 0.14, 0.1], 64, 0.25), roughness: 0.95 },
      mesh: soil,
    },
  ];
};

const TERRACOTTA: Rgb = [0.62, 0.33, 0.22];
const WHITE: Rgb = [0.86, 0.85, 0.82];
const GRAPHITE: Rgb = [0.22, 0.22, 0.23];

const MONSTERA: Omit<FoliageSpec, "pot" | "leaves"> = {
  outline: monstera,
  leaf: [0.1, 0.28, 0.08],
  veins: 9,
  length: [0.32, 0.55],
  aspect: 0.95,
  petiole: [0.45, 1.0],
  spread: 0.7,
};

const HEART: Omit<FoliageSpec, "pot" | "leaves"> = {
  outline: heart,
  leaf: [0.16, 0.38, 0.1],
  veins: 5,
  length: [0.09, 0.15],
  aspect: 0.8,
  petiole: [0.12, 0.4],
  spread: 0.95,
};

const LOBED: Omit<FoliageSpec, "pot" | "leaves"> = {
  outline: lobed,
  leaf: [0.12, 0.3, 0.09],
  veins: 7,
  length: [0.45, 0.75],
  aspect: 0.9,
  petiole: [0.5, 1.1],
  spread: 0.85,
};

const potOf = (radius: number, height: number, colour: Rgb): FoliageSpec["pot"] => ({
  radius,
  height,
  colour,
});

/** Three variants of each plant: young in a small pot, grown, and large. */
export const FOLIAGE_PLANTS: Readonly<Record<string, readonly FoliageSpec[]>> = {
  monstera: [
    {
      ...MONSTERA,
      leaves: 7,
      length: [0.25, 0.4],
      petiole: [0.35, 0.7],
      pot: potOf(0.16, 0.3, TERRACOTTA),
    },
    { ...MONSTERA, leaves: 11, pot: potOf(0.22, 0.38, WHITE) },
    {
      ...MONSTERA,
      leaves: 15,
      length: [0.4, 0.65],
      petiole: [0.6, 1.25],
      pot: potOf(0.28, 0.45, GRAPHITE),
    },
  ],
  "philodendron-heart": [
    { ...HEART, leaves: 22, pot: potOf(0.09, 0.16, TERRACOTTA) },
    { ...HEART, leaves: 32, petiole: [0.15, 0.55], pot: potOf(0.12, 0.2, WHITE) },
    { ...HEART, leaves: 44, petiole: [0.2, 0.7], pot: potOf(0.15, 0.26, GRAPHITE) },
  ],
  "philodendron-lobed": [
    {
      ...LOBED,
      leaves: 8,
      length: [0.35, 0.55],
      petiole: [0.4, 0.8],
      pot: potOf(0.2, 0.34, TERRACOTTA),
    },
    { ...LOBED, leaves: 12, pot: potOf(0.26, 0.42, GRAPHITE) },
    {
      ...LOBED,
      leaves: 16,
      length: [0.55, 0.85],
      petiole: [0.6, 1.3],
      pot: potOf(0.32, 0.5, WHITE),
    },
  ],
};
