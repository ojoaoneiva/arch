/**
 * Models made by hand in Blender (ADR-087), one file per plant in `tooling/content/inputs/blender/`:
 * nodes `lod0`, `lod1` and `lod2` hold the three levels of detail, each already drawn for its
 * distance. The pipeline keeps them as they are instead of thinning the closest one, and keeps the
 * colours per vertex (each frond's tone, the shade inside a crown).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NodeIO, type Document, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { byMaterial, partsOf, variantRoots, type MaterialPart } from "./model-read.ts";

const INPUTS = join(process.cwd(), "tooling", "content", "inputs", "blender");
const LEVELS = ["lod0", "lod1", "lod2"] as const;

export const authoredDocument = async (file: string): Promise<Document> =>
  new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .readBinary(new Uint8Array(readFileSync(join(INPUTS, `${file}.glb`))));

const levelNode = (doc: Document, name: string): Node => {
  const [node] = variantRoots(doc, [name]);
  if (node === undefined) throw new Error(`the authored model has no ${name}`);
  return node;
};

/** The parts of each level, closest first. */
export const authoredLevels = (doc: Document): MaterialPart[][] =>
  LEVELS.map((name) => byMaterial(partsOf(levelNode(doc, name))));
