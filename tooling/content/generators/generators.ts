/**
 * The generated models (M8, M9): each name builds a glTF document with one top node per
 * variant, which the model step splits, reduces to levels of detail and writes like a fetched
 * model. Seeds are fixed: the same files on every run.
 */
import type { Document } from "@gltf-transform/core";
import { PALMS } from "./palm-species.ts";
import { plantDocument, type PlantPart } from "./plant-document.ts";
import { boxwood } from "./boxwood.ts";
import { HERBS } from "./herbs.ts";
import { licuala } from "./licuala.ts";
import { screwpine } from "./screwpine.ts";
import { TREES } from "./trees.ts";

const fromVariants =
  (make: () => Promise<PlantPart[][]>): (() => Promise<Document>) =>
  async () =>
    plantDocument(await make());

const GENERATORS: Readonly<Record<string, () => Promise<Document>>> = {
  ...Object.fromEntries(
    Object.entries({ ...PALMS, ...TREES, ...HERBS, licuala, screwpine, boxwood }).map(
      ([name, make]) => [name, fromVariants(make)],
    ),
  ),
};

export const generate = async (name: string): Promise<Document> => {
  const make = GENERATORS[name];
  if (make === undefined) throw new Error(`No generator named ${name}`);
  return make();
};
