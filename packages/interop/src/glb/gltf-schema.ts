/**
 * The part of a glTF 2.0 description the GLB reader looks at (M8, ADR-063): the scene tree,
 * the meshes' POSITION accessors and their bounds, and what could reach outside the file.
 * Everything else passes through to three.js untouched; unknown keys are dropped here.
 */
import { z } from "zod";

const index = z.number().int().min(0).max(1_000_000);
const num = z.number();
const vec3 = z.tuple([num, num, num]);

const nodeSchema = z.object({
  children: z.array(index).max(100_000).optional(),
  mesh: index.optional(),
  matrix: z.array(num).length(16).optional(),
  translation: vec3.optional(),
  rotation: z.tuple([num, num, num, num]).optional(),
  scale: vec3.optional(),
});

const accessorSchema = z.object({
  componentType: z.number().int(),
  normalized: z.boolean().optional(),
  count: z.number().int().min(0),
  type: z.string().max(8),
  min: z.array(num).max(16).optional(),
  max: z.array(num).max(16).optional(),
});

const meshSchema = z.object({
  primitives: z
    .array(z.object({ attributes: z.record(z.string().max(64), index) }))
    .min(1)
    .max(1_000),
});

export const gltfSchema = z.object({
  asset: z.object({ version: z.string().regex(/^2\.\d+$/) }),
  scene: index.optional(),
  scenes: z
    .array(z.object({ nodes: z.array(index).max(100_000).optional() }))
    .max(64)
    .optional(),
  nodes: z.array(nodeSchema).optional(),
  meshes: z.array(meshSchema).optional(),
  accessors: z.array(accessorSchema).optional(),
  buffers: z
    .array(z.object({ byteLength: z.number().int().min(0), uri: z.string().optional() }))
    .optional(),
  images: z.array(z.object({ uri: z.string().optional() })).optional(),
  materials: z.array(z.unknown()).optional(),
  extensionsRequired: z.array(z.string().max(64)).max(64).optional(),
});
export type Gltf = z.infer<typeof gltfSchema>;
export type GltfNode = z.infer<typeof nodeSchema>;
