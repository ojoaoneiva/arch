/**
 * The pinnate palms of the library (M9) and their variants, built by palms.ts.
 *
 * - Coconut (Cocos nucifera): the reference of ADR-064 and docs/05; same values as before.
 * - High plateau coconut palm (Beccariophoenix alfredii): one straight pale trunk, stiff fronds
 *   of 3 to 4 m, a fibrous band of leaf bases under the crown; a young one without a trunk.
 * - Areca (Dypsis lutescens): a clump of thin ringed green stems leaning out, each with a few
 *   arching fronds of about 2 m.
 *
 * Sizes from the species' typical heights (VERIFICAR before they are quoted). Metres, Y up.
 */
import { crown, palm, type PalmSpecies, type StemSpec } from "./palms.ts";
import type { PlantPart } from "./plant-document.ts";
import { random } from "./mesh-builder.ts";

const COCONUT: PalmSpecies = {
  name: "coconut",
  green: "frond-green.jpg",
  yellow: 0.4,
  dry: "frond-dry.jpg",
  trunk: "trunk.jpg",
  radius: (t) => 0.13 + 0.05 * (1 - t) + 0.1 * Math.exp(-t * 18),
  crownBase: [0.7, 0.2],
  width: [0.75, 0.6],
  sag: [0.22, 0.6],
  nuts: true,
};

/** The three palms of the reference: young, tall, and a clump of three leaning stems. */
const COCONUTS: readonly (readonly StemSpec[])[] = [
  [{ height: 4.2, lean: 0.35, azimuth: 0.4, base: [0, 0, 0], crown: crown(24, 4, 4.0) }],
  [{ height: 11, lean: 0.8, azimuth: 2.1, base: [0, 0, 0], crown: crown(20, 9, 4.4) }],
  [
    { height: 10.5, lean: 2.2, azimuth: 2.6, base: [0, 0, 0], crown: crown(16, 6, 4.2) },
    { height: 9.2, lean: 1.0, azimuth: 0.9, base: [0.35, 0, -0.2], crown: crown(16, 5, 4.0) },
    { height: 7.4, lean: 1.6, azimuth: -0.6, base: [0.5, 0, 0.3], crown: crown(14, 5, 3.6) },
  ],
];

const BECCARIOPHOENIX: PalmSpecies = {
  name: "beccariophoenix",
  green: "frond-green.jpg",
  yellow: 0.3,
  dry: "frond-dry.jpg",
  trunk: "trunk.jpg",
  bases: "leaf-base.jpg",
  radius: (t) => 0.17 + 0.04 * (1 - t) + 0.08 * Math.exp(-t * 16),
  crownBase: [1.1, 0.24],
  width: [0.7, 0.55],
  sag: [0.12, 0.45],
};

const BECCARIOPHOENIXES: readonly (readonly StemSpec[])[] = [
  [{ height: 0.2, lean: 0, azimuth: 0, base: [0, 0, 0], crown: crown(18, 3, 2.8, [1.2, -0.1]) }],
  [
    {
      height: 6.5,
      lean: 0.15,
      azimuth: 1.2,
      base: [0, 0, 0],
      crown: crown(20, 4, 3.6, [1.1, -0.5]),
    },
  ],
  [{ height: 9, lean: 0.25, azimuth: 2.4, base: [0, 0, 0], crown: crown(22, 5, 3.9, [1.1, -0.6]) }],
];

const ARECA: PalmSpecies = {
  name: "areca",
  green: "frond-green.jpg",
  yellow: "frond-yellow.jpg",
  dry: "frond-dry.jpg",
  trunk: "trunk.jpg",
  radius: (t) => 0.045 - 0.012 * t + 0.015 * Math.exp(-t * 20),
  crownBase: [0.45, 0.04],
  width: [0.7, 0.5],
  sag: [0.1, 0.35],
};

/** A clump of `count` stems up to `height`, leaning out around the base. */
const arecaClump = (count: number, height: number, seed: number): StemSpec[] => {
  const rnd = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2.4 + rnd();
    const h = height * (0.45 + 0.55 * rnd());
    const r = 0.06 + 0.18 * rnd();
    return {
      height: h,
      lean: h * (0.05 + 0.12 * rnd()),
      azimuth: a,
      base: [Math.cos(a) * r, 0, Math.sin(a) * r],
      crown: crown(5 + Math.floor(rnd() * 3), 1, 1.5 + 0.5 * rnd(), [1.35, 0.15]),
    };
  });
};

const ARECAS: readonly (readonly StemSpec[])[] = [
  arecaClump(8, 2.4, 7),
  arecaClump(13, 3.6, 8),
  arecaClump(18, 5, 9),
];

const variants = (
  species: PalmSpecies,
  stems: readonly (readonly StemSpec[])[],
  seed: number,
): (() => Promise<PlantPart[][]>) => {
  const make = palm(species);
  return async () => Promise.all(stems.map((s, i) => make(s, seed + i)));
};

export const PALMS: Readonly<Record<string, () => Promise<PlantPart[][]>>> = {
  "coconut-palm": variants(COCONUT, COCONUTS, 101),
  beccariophoenix: variants(BECCARIOPHOENIX, BECCARIOPHOENIXES, 201),
  areca: variants(ARECA, ARECAS, 301),
};
