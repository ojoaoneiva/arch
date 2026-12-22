/**
 * What a DXF import produces: plain data, ready to be validated again by the core's element
 * schemas in the editor (SEC-23) and added as one command. No paths, no file contents beyond
 * the geometry and the layer names.
 */
import { z } from "zod";

export const DXF_LIMITS = {
  /** Bytes of DXF text read at most (SEC-22). */
  bytes: 64 * 1024 * 1024,
  /** Elements produced at most, blocks exploded included. */
  bodies: 200_000,
  /** Nesting of block inserts inside blocks. */
  blockDepth: 8,
  layers: 2_000,
  /** Characters of one text. */
  text: 1_000,
} as const;

const finite = z.number();
const point = z.object({ x: finite, y: finite });

export const importedBodySchema = z.object({
  kind: z.string().min(1).max(100),
  props: z.record(z.string(), z.unknown()),
  layer: z.string().max(255).optional(),
});

export const importedDrawingSchema = z.object({
  layers: z.array(z.string().min(1).max(255)).max(DXF_LIMITS.layers),
  bodies: z.array(importedBodySchema).max(DXF_LIMITS.bodies),
  /** How many entities of each unsupported type were skipped (shown to the user). */
  skipped: z.record(z.string().max(40), z.number().int().nonnegative()),
  /** Millimetres per drawing unit, from $INSUNITS (1 when unitless). */
  unitScale: finite.positive(),
  truncated: z.boolean(),
});

export type ImportedBody = z.infer<typeof importedBodySchema>;
export type ImportedDrawing = z.infer<typeof importedDrawingSchema>;

export const dxfPoint = point;

export type DxfReadError = { readonly code: "file-too-large" } | { readonly code: "corrupt-file" };
