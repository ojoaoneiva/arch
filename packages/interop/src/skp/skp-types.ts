/**
 * What crosses the process boundary for SketchUp (M4.11, SEC-13, SEC-21): plain triangle groups
 * in millimetres, Z up. Imports come from the worker and exports from the renderer; both are
 * checked against the same limits before anything uses them.
 */
import { MESH_LIMITS, MESH_MAX_COORDINATE, type MeshGroup } from "@grafita/core";
import { z } from "zod";

/** Largest .skp read (64 MiB): well under what the parser handles (doc 06). */
export const SKP_MAX_BYTES = 64 * 1024 * 1024;

const coordinate = z.number().min(-MESH_MAX_COORDINATE).max(MESH_MAX_COORDINATE);
const point = z.object({ x: coordinate, y: coordinate });

const groupSchema = z
  .object({
    color: z.tuple([z.int().min(0).max(255), z.int().min(0).max(255), z.int().min(0).max(255)]),
    positions: z.array(coordinate).max(MESH_LIMITS.vertices * 3),
    indices: z.array(z.int().min(0)).max(MESH_LIMITS.triangles * 3),
  })
  .refine((g) => g.positions.length % 3 === 0 && g.indices.length % 3 === 0, "not-triangles")
  .refine((g) => g.indices.every((i) => i < g.positions.length / 3), "index-out-of-range");

const withinTotals = (groups: readonly MeshGroup[]): boolean =>
  groups.reduce((n, g) => n + g.indices.length / 3, 0) <= MESH_LIMITS.triangles &&
  groups.reduce((n, g) => n + g.positions.length / 3, 0) <= MESH_LIMITS.vertices;

/** An imported model, centred on its footprint with z = 0 at its lowest point. */
export interface SkpImport {
  readonly groups: readonly MeshGroup[];
  /** Convex footprint seen from above, counter-clockwise. */
  readonly outline: readonly { readonly x: number; readonly y: number }[];
  readonly height: number;
  /** Where the local origin was in the file, to place the object where it was drawn. */
  readonly origin: { readonly x: number; readonly y: number; readonly z: number };
}

export const skpImportSchema = z.object({
  groups: z.array(groupSchema).min(1).max(MESH_LIMITS.groups).refine(withinTotals, "too-large"),
  outline: z.array(point).min(3).max(512),
  height: z.number().min(0).max(MESH_MAX_COORDINATE),
  origin: z.object({ x: coordinate, y: coordinate, z: coordinate }),
});

export interface SkpExportGroup extends MeshGroup {
  /** Group and material name in the file ("Paredes"), in the interface language. */
  readonly name: string;
}

export interface SkpExport {
  readonly groups: readonly SkpExportGroup[];
}

const namedGroup = z.intersection(groupSchema, z.object({ name: z.string().min(1).max(100) }));

export const skpExportSchema = z.object({
  groups: z.array(namedGroup).min(1).max(MESH_LIMITS.groups).refine(withinTotals, "too-large"),
});
