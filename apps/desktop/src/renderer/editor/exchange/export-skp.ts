/**
 * The model's 3D as a SketchUp export (M4.11, doc 06): the solids of every level, existing and
 * new (demolished ones left out), merged into one group per category with the colours of the
 * shaded 3D style. One-way: SketchUp gets meshes, not walls or doors.
 */
import { MESH_LIMITS, type MeshExport, type MeshGroup, type Model } from "@grafita/core";
import { lookOf } from "@grafita/render3d";
import {
  BIM_SOLIDS,
  createSolidRegistry,
  deriveSolids,
  type Solid,
  type SolidMaterial,
} from "@grafita/views";

const SOLIDS = createSolidRegistry(BIM_SOLIDS);
const PHASES = new Set(["existing", "new"] as const);

const rgbOf = (material: SolidMaterial): MeshGroup["color"] => {
  const color = lookOf("shaded", material).color;
  return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
};

const merged = (solids: readonly Solid[]): { positions: number[]; indices: number[] } => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { mesh } of solids) {
    const offset = positions.length / 3;
    positions.push(...mesh.positions);
    for (const index of mesh.indices) indices.push(index + offset);
  }
  return { positions, indices };
};

/** Undefined when the model has no 3D or is over the export limits. */
export const skpExport = (
  model: Model,
  nameOf: (material: SolidMaterial) => string,
): MeshExport | undefined => {
  const solids = deriveSolids(model, SOLIDS, { phases: PHASES });
  const byMaterial = new Map<SolidMaterial, Solid[]>();
  for (const solid of solids) {
    const list = byMaterial.get(solid.material);
    if (list === undefined) byMaterial.set(solid.material, [solid]);
    else list.push(solid);
  }
  const groups = [...byMaterial].map(([material, list]) => ({
    name: nameOf(material),
    color: rgbOf(material),
    ...merged(list),
  }));
  const triangles = groups.reduce((n, g) => n + g.indices.length / 3, 0);
  const vertices = groups.reduce((n, g) => n + g.positions.length / 3, 0);
  if (triangles === 0 || triangles > MESH_LIMITS.triangles || vertices > MESH_LIMITS.vertices)
    return undefined;
  return { groups };
};
