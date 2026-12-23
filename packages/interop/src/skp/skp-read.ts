/**
 * Reads a .skp into plain triangle groups (M4.11), behind OpenSKP (version pinned, ADR-040).
 * Runs only in the isolated worker (SEC-21): the file is hostile, so any parser failure becomes
 * "corrupt" and the triangle count is checked while reading. Nothing from the file is logged.
 *
 * Units and axes: OpenSKP bakes each placed mesh in metres with Y up (glTF); the model works in
 * millimetres with Z up, so (x, y, z) becomes (1000 x, -1000 z, 1000 y). The result is centred
 * on its footprint, with z = 0 at its lowest point.
 */
import { err, ok, MESH_LIMITS, type MeshGroup, type Result } from "@grafita/core";
import { buildScene, worldPositions, type GlbPrimitive } from "openskp";
import { simplifiedHull } from "./skp-outline.ts";
import type { SkpImport } from "./skp-types.ts";

export type SkpReadError = "corrupt" | "too-large" | "empty";

interface Building {
  positions: number[];
  indices: number[];
  color: readonly [number, number, number];
}

const GREY = [200, 200, 200] as const;

/** sRGB colour of a glTF material (OpenSKP keeps SketchUp's colour divided by 255). */
const colorOf = (material: unknown): readonly [number, number, number] => {
  const factor = (material as { pbrMetallicRoughness?: { baseColorFactor?: unknown } } | undefined)
    ?.pbrMetallicRoughness?.baseColorFactor;
  if (!Array.isArray(factor) || factor.length < 3) return GREY;
  const [r, g, b] = (factor as unknown[]).map((v) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.round(Math.min(1, Math.max(0, v)) * 255)
      : 200,
  );
  return [r ?? 200, g ?? 200, b ?? 200];
};

const append = (into: Building, prim: GlbPrimitive): void => {
  const world = worldPositions(prim);
  const offset = into.positions.length / 3;
  for (let i = 0; i + 2 < world.length; i += 3)
    into.positions.push(
      (world[i] ?? 0) * 1000,
      -(world[i + 2] ?? 0) * 1000,
      (world[i + 1] ?? 0) * 1000,
    );
  for (const index of prim.indices) into.indices.push(index + offset);
};

const collect = (
  prims: readonly GlbPrimitive[],
  materials: readonly unknown[],
): Result<Building[], SkpReadError> => {
  const byMaterial = new Map<number, Building>();
  let triangles = 0;
  for (const prim of prims) {
    triangles += prim.indices.length / 3;
    if (triangles > MESH_LIMITS.triangles || byMaterial.size >= MESH_LIMITS.groups)
      return err("too-large");
    const known = byMaterial.get(prim.materialIndex);
    const group = known ?? {
      positions: [],
      indices: [],
      color: colorOf(materials[prim.materialIndex]),
    };
    byMaterial.set(prim.materialIndex, group);
    append(group, prim);
  }
  const groups = [...byMaterial.values()].filter((g) => g.indices.length > 0);
  return groups.length === 0 ? err("empty") : ok(groups);
};

const range = (groups: readonly Building[], axis: number): { min: number; max: number } => {
  let min = Infinity;
  let max = -Infinity;
  for (const g of groups)
    for (let i = axis; i < g.positions.length; i += 3) {
      const v = g.positions[i] ?? 0;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  return { min, max };
};

const centred = (groups: readonly Building[]): Result<SkpImport, SkpReadError> => {
  const [x, y, z] = [range(groups, 0), range(groups, 1), range(groups, 2)];
  const origin = { x: (x.min + x.max) / 2, y: (y.min + y.max) / 2, z: z.min };
  const moved: MeshGroup[] = groups.map((g) => ({
    color: g.color,
    indices: g.indices,
    positions: g.positions.map((v, i) => v - ([origin.x, origin.y, origin.z][i % 3] ?? 0)),
  }));
  const footprint = moved.flatMap((g) =>
    Array.from({ length: g.positions.length / 3 }, (_, i) => ({
      x: g.positions[i * 3] ?? 0,
      y: g.positions[i * 3 + 1] ?? 0,
    })),
  );
  const outline = simplifiedHull(footprint, 512);
  if (outline.length < 3) return err("empty");
  return ok({ groups: moved, outline, height: z.max - z.min, origin });
};

export const readSkp = (bytes: Uint8Array): Result<SkpImport, SkpReadError> => {
  let scene: ReturnType<typeof buildScene>;
  try {
    scene = buildScene(bytes);
  } catch {
    return err("corrupt");
  }
  const groups = collect(scene.surfacePrimitives ?? scene.glbPrimitives, scene.gltfMaterials);
  return groups.ok ? centred(groups.value) : groups;
};
