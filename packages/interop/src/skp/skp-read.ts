/**
 * Reads a .skp into plain triangle groups (M4.11), behind OpenSKP (version pinned, ADR-040).
 * Runs only in the isolated worker (SEC-21): the file is hostile, so any parser failure becomes
 * "corrupt" and the triangle count is checked while reading. Nothing from the file is logged.
 *
 * Units and axes: OpenSKP bakes each placed mesh in metres with Y up (glTF); the model works in
 * millimetres with Z up, so (x, y, z) becomes (1000 x, -1000 z, 1000 y). The result is centred
 * on its footprint, with z = 0 at its lowest point.
 */
import { err, ok, MESH_LIMITS, triples, type MeshGroup, type Result } from "@grafita/core";
import { buildScene, worldPositions, type GlbPrimitive } from "openskp";
import { withoutBacks } from "./skp-backs.ts";
import { withoutPlates } from "./skp-plates.ts";
import { clustered, type Triangles } from "./skp-reduce.ts";
import { simplifiedHull } from "./skp-outline.ts";
import type { SkpImport } from "./skp-types.ts";

export type SkpReadError = "corrupt" | "too-large" | "empty";

interface Building {
  positions: number[];
  indices: number[];
  color: readonly [number, number, number];
}

const GREY = [200, 200, 200] as const;

const channel = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.round(Math.min(1, Math.max(0, v)) * 255) : 200;

/** sRGB colour of a glTF material (OpenSKP keeps SketchUp's colour divided by 255). */
export const colorOf = (material: unknown): readonly [number, number, number] => {
  const factor = (material as { pbrMetallicRoughness?: { baseColorFactor?: unknown } } | undefined)
    ?.pbrMetallicRoughness?.baseColorFactor;
  if (!Array.isArray(factor) || factor.length < 3) return GREY;
  return [channel(factor[0]), channel(factor[1]), channel(factor[2])];
};

/** One primitive in the model's units and axes. */
const converted = (prim: GlbPrimitive): Triangles => ({
  positions: triples(worldPositions(prim)).flatMap(([x, y, z]) => [x * 1000, -z * 1000, y * 1000]),
  indices: Array.from(prim.indices),
});

const append = (into: Building, { positions, indices }: Triangles): void => {
  const offset = into.positions.length / 3;
  // Loops, not push(...values): a real block has more values than a call takes arguments.
  for (const p of positions) into.positions.push(p);
  for (const index of indices) into.indices.push(index + offset);
};

export interface ReadLimits {
  /** Triangles a file may have, and those the project keeps of it. */
  readonly read: number;
  readonly keep: number;
}
const LIMITS: ReadLimits = { read: 6_000_000, keep: MESH_LIMITS.triangles };

/** Cells tried for a file with too many triangles, in millimetres: the finest that fits wins. */
const CELLS = [3, 5, 8, 13, 21, 34] as const;

/** The primitives merged by material, joined by `cell` (0: as they are); undefined past `keep`. */
const merged = (
  prims: readonly GlbPrimitive[],
  materials: readonly unknown[],
  { cell, keep }: { readonly cell: number; readonly keep: number },
): Building[] | undefined => {
  const byMaterial = new Map<number, Building>();
  let triangles = 0;
  for (const prim of prims) {
    const known = byMaterial.get(prim.materialIndex);
    if (known === undefined && byMaterial.size >= MESH_LIMITS.groups) return undefined;
    const group = known ?? {
      positions: [],
      indices: [],
      color: colorOf(materials[prim.materialIndex]),
    };
    byMaterial.set(prim.materialIndex, group);
    const mesh = cell === 0 ? converted(prim) : clustered(converted(prim), cell);
    triangles += mesh.indices.length / 3;
    if (triangles > keep) return undefined;
    append(group, mesh);
  }
  return [...byMaterial.values()].filter((g) => g.indices.length > 0);
};

/** The primitives merged by material, with fewer triangles if they are too many. */
export const collect = (
  prims: readonly GlbPrimitive[],
  materials: readonly unknown[],
  { read, keep }: ReadLimits = LIMITS,
): Result<Building[], SkpReadError> => {
  const total = prims.reduce((n, p) => n + p.indices.length / 3, 0);
  if (total > read) return err("too-large");
  for (const cell of total > keep ? CELLS : [0]) {
    const groups = merged(prims, materials, { cell, keep });
    if (groups !== undefined) return groups.length === 0 ? err("empty") : ok(groups);
  }
  return err("too-large");
};

const range = (groups: readonly MeshGroup[], axis: 0 | 1 | 2): { min: number; max: number } => {
  // A loop, not Math.min(...values): a real block has more vertices than a call takes arguments.
  let [min, max] = [Infinity, -Infinity];
  for (const { positions } of groups)
    for (let i = axis; i < positions.length; i += 3) {
      const value = positions[i] ?? 0;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  return { min, max };
};

/** Centred on the footprint, z = 0 at the lowest point, with the outline seen from above. */
export const centred = (groups: readonly MeshGroup[]): Result<SkpImport, SkpReadError> => {
  const [x, y, z] = [range(groups, 0), range(groups, 1), range(groups, 2)];
  const origin = { x: (x.min + x.max) / 2, y: (y.min + y.max) / 2, z: z.min };
  const moved: MeshGroup[] = groups.map((g) => ({
    color: g.color,
    indices: g.indices,
    positions: triples(g.positions).flatMap(([px, py, pz]) => [
      px - origin.x,
      py - origin.y,
      pz - origin.z,
    ]),
  }));
  const footprint = moved.flatMap((g) =>
    triples(g.positions).map(([px, py]) => ({ x: px, y: py })),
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
  return groups.ok ? centred(withoutPlates(withoutBacks(groups.value))) : groups;
};
