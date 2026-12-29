/**
 * Fewer draw calls in the live view (M7.3): solids that share a material are drawn as one mesh.
 * A model of a few thousand solids becomes a few dozen meshes. Picking still finds the element:
 * each batch keeps, per triangle, the element it came from (the ray hit gives the triangle).
 * Skins a click passes through go in batches of their own, left out of picking.
 */
import type { ElementId, LevelId } from "@grafita/core";
import type { Solid } from "@grafita/views";

export interface SolidBatch {
  readonly key: string;
  readonly solids: readonly Solid[];
  /** The element of each triangle, in order. */
  readonly sources: readonly ElementId[];
  /** And the level each stands on. */
  readonly levels: readonly (LevelId | undefined)[];
  readonly pickable: boolean;
  readonly triangles: number;
}

export const batchSolids = (
  solids: readonly Solid[],
  materialKey: (solid: Solid) => string,
): readonly SolidBatch[] => {
  const groups = new Map<string, Solid[]>();
  for (const solid of solids) {
    if (solid.mesh.indices.length === 0) continue;
    const key = `${materialKey(solid)}${solid.pickThrough === true || solid.faded === true ? "|through" : ""}`;
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [solid]);
    else group.push(solid);
  }
  return [...groups].map(([key, group]) => {
    const sources: ElementId[] = [];
    const levels: (LevelId | undefined)[] = [];
    for (const solid of group) {
      for (let t = 0; t < solid.mesh.indices.length / 3; t++) {
        sources.push(solid.source);
        levels.push(solid.level);
      }
    }
    return {
      key,
      solids: group,
      sources,
      levels,
      pickable: !key.endsWith("|through"),
      triangles: sources.length,
    };
  });
};

/** Up to `count` points nearest to `eye` (the luminaires lit at night, M7.5). */
export const nearest = <P extends { readonly x: number; readonly y: number; readonly z: number }>(
  points: readonly P[],
  eye: { readonly x: number; readonly y: number; readonly z: number },
  count: number,
): readonly P[] =>
  points
    .map((p) => ({ p, d: (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, count)
    .map(({ p }) => p);

interface Arrays {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
}

/** One geometry from many (positions, normals and texture coordinates laid end to end). */
export const joined = (parts: readonly Arrays[]): Arrays => {
  const size = (key: keyof Arrays): number => parts.reduce((n, p) => n + p[key].length, 0);
  const out = {
    positions: new Float32Array(size("positions")),
    normals: new Float32Array(size("normals")),
    uvs: new Float32Array(size("uvs")),
  };
  const at = { positions: 0, normals: 0, uvs: 0 };
  for (const part of parts) {
    for (const key of ["positions", "normals", "uvs"] as const) {
      out[key].set(part[key], at[key]);
      at[key] += part[key].length;
    }
  }
  return out;
};
