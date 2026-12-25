/**
 * The generated models (M8): each name builds a glTF document with three variants (top
 * nodes), which the model step splits, reduces to levels of detail and writes like a fetched
 * model. Seeds are fixed: the same files on every run.
 */
import type { Document } from "@gltf-transform/core";
import { FOLIAGE_PLANTS, foliagePlant } from "./foliage-plants.ts";
import { boxwoodBall, hedge } from "./hedges.ts";
import { clump, palm, type PalmSpec } from "./palms.ts";
import { plantDocument, type PlantPart } from "./plant-document.ts";

const COCONUT: PalmSpec = {
  height: 9,
  radius: [0.17, 0.12],
  lean: 1.6,
  bulge: 0.12,
  fronds: 22,
  frondLength: 4.6,
  pairs: 36,
  leaflet: [0.9, 0.045],
  sag: 0.35,
  plumose: false,
  coconuts: 9,
  trunk: [0.5, 0.45, 0.38],
  leaf: [0.25, 0.42, 0.12],
};

const ROYAL: PalmSpec = {
  height: 15,
  radius: [0.3, 0.22],
  lean: 0.3,
  bulge: 0.16,
  fronds: 16,
  frondLength: 3.8,
  pairs: 48,
  leaflet: [0.8, 0.035],
  sag: 0.25,
  plumose: true,
  crownshaft: [2.2, 0.24],
  coconuts: 0,
  trunk: [0.64, 0.62, 0.58],
  leaf: [0.22, 0.4, 0.13],
};

const ARECA: PalmSpec = {
  height: 3,
  radius: [0.035, 0.025],
  lean: 0.45,
  bulge: 0,
  fronds: 6,
  frondLength: 1.4,
  pairs: 24,
  leaflet: [0.35, 0.025],
  sag: 0.3,
  plumose: false,
  crownshaft: [0.3, 0.04],
  coconuts: 0,
  trunk: [0.5, 0.58, 0.32],
  leaf: [0.38, 0.55, 0.18],
};

const variants = (make: (i: number) => PlantPart[]): Promise<Document> =>
  plantDocument([0, 1, 2].map(make));

/** A potted foliage plant's three sizes, from its specs; seeds `seed`, `seed + 1`, `seed + 2`. */
const foliage = (name: string, seed: number): Promise<Document> =>
  variants((i) => {
    const spec = FOLIAGE_PLANTS[name]?.[i];
    if (spec === undefined) throw new Error(`No size ${String(i)} for ${name}`);
    return foliagePlant(name, spec, seed + i);
  });

const GENERATORS: Readonly<Record<string, () => Promise<Document>>> = {
  "coconut-palm": () =>
    variants((i) => palm({ ...COCONUT, height: 7 + 2 * i, lean: 1.2 + 0.4 * i }, 101 + i)),
  "royal-palm": () =>
    variants((i) =>
      palm({ ...ROYAL, height: 12 + 3 * i, radius: [0.27 + 0.03 * i, 0.2 + 0.02 * i] }, 201 + i),
    ),
  "areca-palm": () =>
    variants((i) => clump({ ...ARECA, height: 2 + i, pairs: 20 }, 6 + 2 * i, 301 + i)),
  monstera: () => foliage("monstera", 401),
  "philodendron-heart": () => foliage("philodendron-heart", 501),
  "philodendron-lobed": () => foliage("philodendron-lobed", 601),
  hedge: () =>
    variants((i) =>
      hedge(
        [
          [1, 0.8, 0.5],
          [2, 1.2, 0.6],
          [3, 1.8, 0.8],
        ][i] as [number, number, number],
        701 + i,
      ),
    ),
  "boxwood-ball": () => variants((i) => boxwoodBall(0.3 + 0.15 * i, 801 + i)),
};

export const generate = async (name: string): Promise<Document> => {
  const make = GENERATORS[name];
  if (make === undefined) throw new Error(`No generator named ${name}`);
  return make();
};
