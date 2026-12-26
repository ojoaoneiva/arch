/**
 * The generated models (M8, M9): each name builds a glTF document with one top node per
 * variant, which the model step splits, reduces to levels of detail and writes like a fetched
 * model. Seeds are fixed: the same files on every run.
 */
import type { Document } from "@gltf-transform/core";
import { COCONUTS, coconutPalm } from "./coconut-palms.ts";
import { plantDocument } from "./plant-document.ts";

const GENERATORS: Readonly<Record<string, () => Promise<Document>>> = {
  "coconut-palm": async () =>
    plantDocument(await Promise.all(COCONUTS.map((stems, i) => coconutPalm(stems, 101 + i)))),
};

export const generate = async (name: string): Promise<Document> => {
  const make = GENERATORS[name];
  if (make === undefined) throw new Error(`No generator named ${name}`);
  return make();
};
