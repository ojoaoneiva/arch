/**
 * What the GLB reader returns (M8, ADR-063), checked again where it is used (the main process
 * validates the worker's reply, the renderer the main process's): the file's own bytes, its
 * name, and the footprint and height worked out from it, in millimetres, as an imported
 * library object keeps them.
 */
import { z } from "zod";

/** Largest model file accepted: the project's asset limit. */
export const GLB_MAX_BYTES = 32 * 1024 * 1024;

export const GLB_LIMITS = {
  /** The JSON chunk: the scene's description, not its data. */
  json: 4 * 1024 * 1024,
  nodes: 20_000,
  meshes: 10_000,
  accessors: 50_000,
  images: 128,
  materials: 2_000,
  /** Nesting of nodes in the scene tree. */
  depth: 64,
} as const;

/** Extensions three.js reads without a decoder (no WebAssembly, no worker). */
export const GLB_EXTENSIONS = [
  "KHR_materials_clearcoat",
  "KHR_materials_emissive_strength",
  "KHR_materials_ior",
  "KHR_materials_sheen",
  "KHR_materials_specular",
  "KHR_materials_transmission",
  "KHR_materials_unlit",
  "KHR_materials_volume",
  "KHR_mesh_quantization",
  "KHR_texture_transform",
  "EXT_texture_webp",
] as const;

const point = z.object({ x: z.number(), y: z.number() });

export const glbImportSchema = z.object({
  data: z.instanceof(Uint8Array).refine((d) => d.byteLength <= GLB_MAX_BYTES, "too-large"),
  outline: z.array(point).min(3).max(64),
  height: z.number().positive().max(1_000_000),
});
export type GlbImport = z.infer<typeof glbImportSchema>;

export type GlbError = "corrupt" | "too-large" | "external" | "unsupported";
