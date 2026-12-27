/**
 * Plants of rosettes (M9), from the author's leaf scans (rosette.ts):
 *
 * - Banana (Musa): a pseudostem of leaf sheaths and a crown of big leaves, the older ones torn
 *   by the wind, dry ones hanging; three sizes, the smaller with suckers around.
 * - Ti plant (Cordyline fruticosa): a few thin canes, each topped by a rosette of broad leaves;
 *   green, lime and red forms.
 * - Bromeliad (Guzmania sanguinea): a low rosette of channelled leaves, reddening towards the
 *   middle, with a cone of red bracts; one, two and three plants.
 * - Lamb's ear (Stachys byzantina): mats of small rosettes of felted silver leaves on the
 *   ground.
 *
 * Sizes from the species' typical habit (VERIFICAR before they are quoted). Metres, Y up.
 */
import type { AtlasRect } from "./frond-atlas.ts";
import { add, builder, random, tube, type Builder, type V3 } from "./mesh-builder.ts";
import { barkMaterial, bledAtlas, leafMaterial, once } from "./plant-kit.ts";
import type { MaterialSpec, PlantPart } from "./plant-document.ts";
import { rosette } from "./rosette.ts";
import { packAtlas } from "./scan-atlas.ts";
import { leafScans, texture } from "./scan-load.ts";

interface Kit {
  readonly rects: readonly AtlasRect[];
  readonly leaves: MaterialSpec;
  readonly stem: MaterialSpec | undefined;
}

const kitOf = (plant: string, scans: readonly string[], stem?: string): (() => Promise<Kit>) =>
  once(async () => {
    const atlas = packAtlas(await leafScans(plant, scans), 2048);
    return {
      rects: atlas.rects,
      leaves: leafMaterial(plant, bledAtlas(atlas.pixels)),
      stem: stem === undefined ? undefined : barkMaterial(plant, await texture(plant, stem)),
    };
  });

const parts = (kit: Kit, leaves: Builder, stem?: Builder): PlantPart[] => [
  { material: kit.leaves, mesh: leaves },
  ...(kit.stem === undefined || stem === undefined ? [] : [{ material: kit.stem, mesh: stem }]),
];

const r = (kit: Kit, i: number): AtlasRect => kit.rects[i] ?? (kit.rects[0] as AtlasRect);

/** A straight-ish stem from `base`, `height` tall, leaning `lean` towards `azimuth`. */
const stemPath = (base: V3, height: number, [lean, azimuth]: readonly [number, number]): V3[] =>
  Array.from({ length: 7 }, (_, i) => {
    const t = i / 6;
    return add(base, [
      Math.cos(azimuth) * lean * t * t,
      height * t,
      Math.sin(azimuth) * lean * t * t,
    ]);
  });

// Banana: scans green, torn, dry; the pseudostem tiles.
const bananaKit = kitOf(
  "banana",
  ["leaf-green.jpg", "leaf-torn.jpg", "leaf-dry.jpg"],
  "pseudostem.jpg",
);

const bananaStem = (
  kit: Kit,
  b: { leaves: Builder; stem: Builder },
  s: { base: V3; height: number; leaf: number; seed: number },
): void => {
  const rnd = random(s.seed);
  const path = stemPath(s.base, s.height, [0.05 * s.height * rnd(), rnd() * 6]);
  const radius = 0.035 + 0.035 * s.height;
  tube(b.stem, path, (t) => radius * (1.15 - 0.35 * t), { sides: 9, vRepeat: 1.2 });
  rosette(
    b.leaves,
    {
      at: path[path.length - 1] as V3,
      leaves: Math.round(6 + 1.2 * s.height),
      length: [s.leaf * 0.6, s.leaf],
      rise: [1.4, -0.05],
      sag: [0.05, 0.55],
      fold: 0.3,
      width: 1,
      scan: (age, x) => (age > 0.55 && x < 0.6 ? r(kit, 1) : r(kit, 0)),
      rows: 8,
      across: 4,
      dry: { count: 2 + Math.floor(s.height / 2), scan: r(kit, 2), length: s.leaf * 0.7 },
    },
    rnd,
  );
};

const BANANAS: readonly (readonly { base: V3; height: number; leaf: number }[])[] = [
  [{ base: [0, 0, 0], height: 3.2, leaf: 2.4 }],
  [
    { base: [0, 0, 0], height: 2.2, leaf: 2.0 },
    { base: [0.45, 0, 0.2], height: 0.9, leaf: 1.2 },
  ],
  [
    { base: [0, 0, 0], height: 1.4, leaf: 1.6 },
    { base: [0.4, 0, -0.25], height: 0.7, leaf: 1.1 },
    { base: [-0.3, 0, 0.35], height: 0.35, leaf: 0.8 },
  ],
];

const banana = async (): Promise<PlantPart[][]> => {
  const kit = await bananaKit();
  return BANANAS.map((stems, v) => {
    const b = { leaves: builder(), stem: builder() };
    stems.forEach((s, i) => {
      bananaStem(kit, b, { ...s, seed: 501 + v * 7 + i });
    });
    return parts(kit, b.leaves, b.stem);
  });
};

// Ti plant: scans green, lime, red, dry; the canes tile.
const cordylineKit = kitOf(
  "cordyline",
  ["leaf-green.jpg", "leaf-lime.jpg", "leaf-red.jpg", "leaf-dry.jpg"],
  "trunk.jpg",
);

const CORDYLINES = [
  { canes: 3, height: 1.2, scans: [0, 0, 1] },
  { canes: 4, height: 1.8, scans: [1, 1, 0] },
  { canes: 5, height: 2.3, scans: [2] },
] as const;

const cordyline = async (): Promise<PlantPart[][]> => {
  const kit = await cordylineKit();
  return CORDYLINES.map((form, v) => {
    const rnd = random(601 + v);
    const b = { leaves: builder(), stem: builder() };
    for (let i = 0; i < form.canes; i += 1) {
      const a = i * 2.4 + rnd();
      const height = form.height * (0.55 + 0.45 * rnd());
      const path = stemPath([Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06], height, [
        height * 0.18 * rnd(),
        a,
      ]);
      tube(b.stem, path, (t) => 0.022 - 0.008 * t, { sides: 6, vRepeat: 0.35 });
      rosette(
        b.leaves,
        {
          at: path[path.length - 1] as V3,
          leaves: 16 + Math.floor(rnd() * 6),
          length: [0.3, 0.55],
          rise: [1.35, -0.45],
          sag: [0.1, 0.55],
          fold: 0.15,
          width: 1,
          scan: (_, x) => r(kit, form.scans[Math.floor(x * form.scans.length)] ?? 0),
          dry: { count: 2, scan: r(kit, 3), length: 0.4 },
        },
        rnd,
      );
    }
    return parts(kit, b.leaves, b.stem);
  });
};

// Bromeliad: scans green with a red base, pink-red, bract, dry.
const guzmaniaKit = kitOf("guzmania", [
  "leaf-green.jpg",
  "leaf-red.jpg",
  "bract.jpg",
  "leaf-dry.jpg",
]);

const guzmaniaPlant = (kit: Kit, b: Builder, at: V3, rnd: () => number): void => {
  rosette(
    b,
    {
      at,
      leaves: 18,
      length: [0.25, 0.45],
      rise: [1.25, 0.12],
      sag: [0.15, 0.75],
      fold: -0.35,
      width: 1,
      scan: (age, x) => (age < 0.25 && x < 0.7 ? r(kit, 1) : r(kit, 0)),
      dry: { count: 2, scan: r(kit, 3), length: 0.3, rise: 0.06 },
    },
    rnd,
  );
  for (let k = 0; k < 4; k += 1)
    rosette(
      b,
      {
        at: add(at, [0, 0.06 + 0.07 * k, 0]),
        leaves: 4,
        length: [0.16 - 0.025 * k, 0.17 - 0.025 * k],
        rise: [1.15, 0.6],
        sag: [0.1, 0.3],
        fold: -0.2,
        width: 1,
        scan: () => r(kit, 2),
        rows: 4,
        across: 2,
        turn: k * 0.8,
      },
      rnd,
    );
};

const GUZMANIAS: readonly (readonly V3[])[] = [
  [[0, 0, 0]],
  [
    [0, 0, 0],
    [0.4, 0, 0.12],
  ],
  [
    [0, 0, 0],
    [0.42, 0, 0.1],
    [0.12, 0, -0.4],
  ],
];

const guzmania = async (): Promise<PlantPart[][]> => {
  const kit = await guzmaniaKit();
  return GUZMANIAS.map((plants, v) => {
    const rnd = random(701 + v);
    const b = builder();
    for (const at of plants) guzmaniaPlant(kit, b, at, rnd);
    return parts(kit, b);
  });
};

// Lamb's ear: scans silver, green, dry.
const stachysKit = kitOf("stachys", ["leaf-silver.jpg", "leaf-green.jpg", "leaf-dry.jpg"]);

const STACHYS = [
  { rosettes: 9, radius: 0.22 },
  { rosettes: 22, radius: 0.45 },
  { rosettes: 44, radius: 0.75 },
] as const;

const stachys = async (): Promise<PlantPart[][]> => {
  const kit = await stachysKit();
  return STACHYS.map((mat, v) => {
    const rnd = random(801 + v);
    const b = builder();
    for (let i = 0; i < mat.rosettes; i += 1) {
      const [a, d] = [i * 2.4, mat.radius * Math.sqrt((i + 0.5) / mat.rosettes)];
      const scale = 0.8 + 0.4 * rnd();
      rosette(
        b,
        {
          at: [Math.cos(a) * d, 0.01, Math.sin(a) * d],
          leaves: 10 + Math.floor(rnd() * 5),
          length: [0.07 * scale, 0.17 * scale],
          rise: [1.25, 0.15],
          sag: [0.1, 0.35],
          fold: 0.1,
          width: 1,
          scan: (age, x) => {
            if (age > 0.85 && x < 0.35) return r(kit, 2);
            return x < 0.3 ? r(kit, 1) : r(kit, 0);
          },
          rows: 3,
          across: 2,
          turn: rnd() * 6,
        },
        rnd,
      );
    }
    return parts(kit, b);
  });
};

export const HERBS: Readonly<Record<string, () => Promise<PlantPart[][]>>> = {
  banana,
  cordyline,
  guzmania,
  stachys,
};
