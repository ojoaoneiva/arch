/**
 * The edges of a mesh worth drawing: those between faces that are not coplanar, and the border.
 * Triangulation diagonals of a flat face are never drawn.
 */
import type { Mesh } from "@grafita/geometry";

interface Edge {
  readonly a: number;
  readonly b: number;
  readonly normals: [number, number, number][];
}

const COPLANAR = Math.cos((1 * Math.PI) / 180);

/** Coordinate `axis` (0 x, 1 y, 2 z) of vertex `i`. */
export const coord = (p: readonly number[], i: number, axis: number): number =>
  p[3 * i + axis] ?? 0;

const vertexKey = (p: readonly number[], i: number): string =>
  `${String(Math.round(coord(p, i, 0) * 2))},${String(Math.round(coord(p, i, 1) * 2))},${String(Math.round(coord(p, i, 2) * 2))}`;

const normalOf = (
  p: readonly number[],
  tri: readonly [number, number, number],
): [number, number, number] => {
  const [i, j, k] = tri;
  const along = (to: number, axis: number): number => coord(p, to, axis) - coord(p, i, axis);
  const x = along(j, 1) * along(k, 2) - along(j, 2) * along(k, 1);
  const y = along(j, 2) * along(k, 0) - along(j, 0) * along(k, 2);
  const z = along(j, 0) * along(k, 1) - along(j, 1) * along(k, 0);
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / l, y / l, z / l];
};

export interface FeatureEdge {
  readonly a: number;
  readonly b: number;
  /** The surface ends here: only one face meets the edge. */
  readonly border: boolean;
}

/** For each vertex, the first one at the same place: faces that touch may not share vertices. */
const welded = (positions: readonly number[]): number[] => {
  const first = new Map<string, number>();
  return Array.from({ length: positions.length / 3 }, (_, i) => {
    const key = vertexKey(positions, i);
    const known = first.get(key);
    if (known === undefined) first.set(key, i);
    return known ?? i;
  });
};

const edgeKey = (a: number, b: number): number => Math.min(a, b) * 2 ** 26 + Math.max(a, b);

const findEdges = ({ positions, indices }: Mesh): readonly FeatureEdge[] => {
  const edges = new Map<number, Edge>();
  const weld = welded(positions);
  for (let t = 0; t < indices.length; t += 3) {
    const tri = [indices[t] ?? 0, indices[t + 1] ?? 0, indices[t + 2] ?? 0] as const;
    const normal = normalOf(positions, tri);
    for (let e = 0; e < 3; e += 1) {
      const a = tri[e] as number;
      const b = tri[(e + 1) % 3] as number;
      const key = edgeKey(weld[a] ?? a, weld[b] ?? b);
      const edge = edges.get(key) ?? { a, b, normals: [] };
      edge.normals.push(normal);
      edges.set(key, edge);
    }
  }
  return [...edges.values()]
    .filter(({ normals }) => {
      const [n, m] = normals;
      if (n === undefined || m === undefined || normals.length > 2) return true;
      return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < COPLANAR;
    })
    .map(({ a, b, normals }) => ({ a, b, border: normals.length === 1 }));
};

const known = new WeakMap<Mesh, readonly FeatureEdge[]>();

/** Edges of a mesh where the surface bends (or ends); found once per mesh. */
export const featureEdges = (mesh: Mesh): readonly FeatureEdge[] => {
  const edges = known.get(mesh) ?? findEdges(mesh);
  known.set(mesh, edges);
  return edges;
};
