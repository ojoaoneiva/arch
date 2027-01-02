/**
 * Smaller model files (M8, ADR-062): KHR_mesh_quantization stores positions as 16-bit integers
 * (with the node's translation and scale bringing them back to metres), normals as 8-bit and
 * texture coordinates in 0..1 as 16-bit, about half the bytes of floats. Unlike meshopt or
 * Draco it needs no decoder (no WebAssembly, which the app's content policy refuses): three.js
 * reads the integers as they are, and the app turns them back into floats when it loads a model.
 *
 * Precision: 16 bits over a 10 m tree are 0.3 mm; over a 50 cm vase, 0.015 mm.
 */
import type { Accessor, Buffer, Document, Node } from "@gltf-transform/core";
import { KHRMeshQuantization } from "@gltf-transform/extensions";
import type { MaterialPart } from "./model-read.ts";

const MAX16 = 32_767;

/** The centre and the half of the largest side of the parts' bounding box. */
const frameOf = (parts: readonly MaterialPart[]): { centre: number[]; half: number } => {
  const [min, max] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (const p of parts)
    for (let i = 0; i < p.positions.length; i += 1) {
      const c = i % 3;
      min[c] = Math.min(min[c] ?? 0, p.positions[i] ?? 0);
      max[c] = Math.max(max[c] ?? 0, p.positions[i] ?? 0);
    }
  const centre = [0, 1, 2].map((c) => ((min[c] ?? 0) + (max[c] ?? 0)) / 2);
  const half = Math.max(...[0, 1, 2].map((c) => ((max[c] ?? 0) - (min[c] ?? 0)) / 2), 1e-6);
  return { centre, half };
};

const quantized = (values: Float32Array, map: (v: number, i: number) => number) => values.map(map);

interface Attribute {
  readonly type: "VEC3" | "VEC2";
  readonly array: Int16Array | Int8Array | Uint16Array | Uint8Array | Float32Array;
  readonly normalized: boolean;
}

const accessorOf = (
  doc: Document,
  buffer: Buffer,
  { type, array, normalized }: Attribute,
): Accessor =>
  doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);

const uvAccessor = (doc: Document, buffer: Buffer, uvs: Float32Array): Accessor => {
  const inUnit = uvs.every((v) => v >= 0 && v <= 1);
  if (!inUnit) return accessorOf(doc, buffer, { type: "VEC2", array: uvs, normalized: false });
  const array = Uint16Array.from(uvs, (v) => Math.round(v * 65_535));
  return accessorOf(doc, buffer, { type: "VEC2", array, normalized: true });
};

/** Colours per vertex in 8 bits. */
const colorAccessor = (doc: Document, buffer: Buffer, colors: Float32Array): Accessor => {
  const array = Uint8Array.from(colors, (v) => Math.round(Math.max(0, Math.min(1, v)) * 255));
  return accessorOf(doc, buffer, { type: "VEC3", array, normalized: true });
};

/** A node whose primitives hold quantized attributes; its transform restores metres. */
export const quantizedNode = (
  doc: Document,
  name: string,
  parts: readonly MaterialPart[],
  buffer: Buffer,
): Node => {
  const { centre, half } = frameOf(parts);
  const mesh = doc.createMesh(name);
  for (const part of parts) {
    const q = quantized(part.positions, (v, i) =>
      Math.round(((v - (centre[i % 3] ?? 0)) / half) * MAX16),
    );
    const prim = doc
      .createPrimitive()
      .setAttribute(
        "POSITION",
        accessorOf(doc, buffer, { type: "VEC3", array: Int16Array.from(q), normalized: true }),
      );
    if (part.normals !== undefined) {
      const n = Int8Array.from(part.normals, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127));
      prim.setAttribute(
        "NORMAL",
        accessorOf(doc, buffer, { type: "VEC3", array: n, normalized: true }),
      );
    }
    if (part.uvs !== undefined) prim.setAttribute("TEXCOORD_0", uvAccessor(doc, buffer, part.uvs));
    if (part.colors !== undefined)
      prim.setAttribute("COLOR_0", colorAccessor(doc, buffer, part.colors));
    const small = part.positions.length / 3 < 65_536;
    const indices = small ? Uint16Array.from(part.indices) : part.indices;
    prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer));
    mesh.addPrimitive(prim.setMaterial(part.material));
  }
  return doc
    .createNode(name)
    .setMesh(mesh)
    .setTranslation([centre[0] ?? 0, centre[1] ?? 0, centre[2] ?? 0])
    .setScale([half, half, half]);
};

export const markQuantized = (doc: Document): void => {
  doc.createExtension(KHRMeshQuantization).setRequired(true);
};
