/**
 * Puts generated plants in a glTF document (M8): one top node per variant, one primitive per
 * material, materials shared by the variants. The model step then treats it like a fetched
 * model (levels of detail, WebP, catalog entry).
 */
import { Document, type Material, type Texture } from "@gltf-transform/core";
import { encodeWebp, type Pixels } from "../codecs.ts";
import type { Builder } from "./mesh-builder.ts";

export interface MaterialSpec {
  readonly name: string;
  readonly color: Pixels;
  readonly normal?: Pixels;
  readonly roughness: number;
  /** Cut out by the colour's alpha (leaf outlines). */
  readonly cutout?: boolean;
}

export interface PlantPart {
  readonly material: MaterialSpec;
  readonly mesh: Builder;
}

const textureOf = async (
  doc: Document,
  name: string,
  pixels: Pixels,
  alpha: boolean,
): Promise<Texture> =>
  doc
    .createTexture(name)
    .setImage(await encodeWebp(pixels, { quality: 95, alpha }))
    .setMimeType("image/webp");

const materialOf = async (doc: Document, spec: MaterialSpec): Promise<Material> => {
  const material = doc
    .createMaterial(spec.name)
    .setBaseColorTexture(
      await textureOf(doc, `${spec.name}-color`, spec.color, spec.cutout === true),
    )
    .setRoughnessFactor(spec.roughness)
    .setMetallicFactor(0)
    .setDoubleSided(true);
  if (spec.normal !== undefined)
    material.setNormalTexture(await textureOf(doc, `${spec.name}-normal`, spec.normal, false));
  if (spec.cutout === true) material.setAlphaMode("MASK").setAlphaCutoff(0.5);
  return material;
};

/** A document with one node per variant. */
export const plantDocument = async (
  variants: readonly (readonly PlantPart[])[],
): Promise<Document> => {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene("plants");
  doc.getRoot().setDefaultScene(scene);
  const materials = new Map<string, Material>();
  for (const [i, parts] of variants.entries()) {
    const mesh = doc.createMesh(`plant-${String(i)}`);
    for (const part of parts) {
      const material = materials.get(part.material.name) ?? (await materialOf(doc, part.material));
      materials.set(part.material.name, material);
      const a = part.mesh.arrays();
      if (a.indices.length === 0) continue;
      const accessor = (type: "VEC3" | "VEC2" | "SCALAR", array: Float32Array | Uint32Array) =>
        doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
      mesh.addPrimitive(
        doc
          .createPrimitive()
          .setAttribute("POSITION", accessor("VEC3", a.positions))
          .setAttribute("NORMAL", accessor("VEC3", a.normals))
          .setAttribute("TEXCOORD_0", accessor("VEC2", a.uvs))
          .setIndices(accessor("SCALAR", a.indices))
          .setMaterial(material),
      );
    }
    scene.addChild(doc.createNode(`plant-${String(i)}`).setMesh(mesh));
  }
  return doc;
};
