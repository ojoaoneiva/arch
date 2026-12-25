/**
 * Geometry of the model pipeline (M8, ADR-062), on plain arrays.
 *
 * A part is one material's triangles: positions (metres, glTF axes: Y up), normals and
 * texture coordinates per vertex, three indices per triangle. Levels of detail come from two
 * reductions:
 *
 * - surfaces (trunks, furniture) are simplified by meshoptimizer, which collapses edges where
 *   the shape changes least and keeps texture seams;
 * - foliage (leaves cut out of cards, fronds) is thinned instead: whole leaves are kept or
 *   dropped, and the kept ones grow a little so the crown keeps its density from afar.
 *   Collapsing edges inside a leaf card would tear it into slivers.
 */
import { MeshoptSimplifier } from "meshoptimizer";

export interface Part {
  readonly positions: Float32Array;
  readonly normals: Float32Array | undefined;
  readonly uvs: Float32Array | undefined;
  readonly indices: Uint32Array;
}

export const triangles = (part: Part): number => part.indices.length / 3;

/** Keeps only the vertices `indices` use, renumbered in first-use order. */
export const compact = (part: Part, indices: Uint32Array): Part => {
  const map = new Int32Array(part.positions.length / 3).fill(-1);
  let count = 0;
  const out = new Uint32Array(indices.length);
  indices.forEach((v, i) => {
    if ((map[v] ?? -1) < 0) map[v] = count++;
    out[i] = map[v] ?? 0;
  });
  const pick = (source: Float32Array | undefined, size: number): Float32Array | undefined => {
    if (source === undefined) return undefined;
    const values = new Float32Array(count * size);
    map.forEach((to, from) => {
      if (to >= 0) values.set(source.subarray(from * size, from * size + size), to * size);
    });
    return values;
  };
  return {
    positions: pick(part.positions, 3) ?? new Float32Array(),
    normals: pick(part.normals, 3),
    uvs: pick(part.uvs, 2),
    indices: out,
  };
};

/** Merges vertices equal in position, normal and coordinates (to 0.1 mm and 1/10000). */
export const weld = (part: Part): Part => {
  const seen = new Map<string, number>();
  const remap = new Uint32Array(part.positions.length / 3);
  const key = (v: number): string => {
    const p = Array.from(part.positions.subarray(v * 3, v * 3 + 3), (x) => Math.round(x * 1e4));
    const n =
      part.normals === undefined
        ? []
        : Array.from(part.normals.subarray(v * 3, v * 3 + 3), (x) => Math.round(x * 1e3));
    const t =
      part.uvs === undefined
        ? []
        : Array.from(part.uvs.subarray(v * 2, v * 2 + 2), (x) => Math.round(x * 1e4));
    return `${p.join(",")}|${n.join(",")}|${t.join(",")}`;
  };
  for (let v = 0; v < remap.length; v += 1) {
    const k = key(v);
    const found = seen.get(k);
    remap[v] = found ?? v;
    if (found === undefined) seen.set(k, v);
  }
  return compact(
    part,
    part.indices.map((v) => remap[v] ?? v),
  );
};

/** The part's surface simplified to about `target` triangles (never more than it has). */
export const simplify = (part: Part, target: number): Part => {
  if (triangles(part) <= target) return part;
  const attributes = part.uvs ?? new Float32Array((part.positions.length / 3) * 2);
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    part.indices,
    part.positions,
    3,
    attributes,
    2,
    [0.5, 0.5],
    null,
    Math.max(3, Math.floor(target) * 3),
    0.05,
    [],
  );
  // Borders and seams can stop the simplifier early: finish with the sloppy pass, which
  // ignores topology (fine at the distances where the coarser levels show).
  const reached = indices.length / 3 <= target * 1.3;
  const final = reached
    ? indices
    : MeshoptSimplifier.simplifySloppy(
        indices,
        part.positions,
        3,
        null,
        Math.max(3, target * 3),
        0.2,
      )[0];
  return compact(part, final);
};

/** Groups triangles into connected pieces (shared vertices): one leaf, one frond, one card. */
export const components = (part: Part): Uint32Array[] => {
  const parent = Int32Array.from({ length: part.positions.length / 3 }, (_, i) => i);
  const root = (v: number): number => {
    let r = v;
    while (parent[r] !== r) r = parent[r] ?? r;
    let c = v;
    while (parent[c] !== r) [c, parent[c]] = [parent[c] ?? r, r];
    return r;
  };
  for (let t = 0; t < part.indices.length; t += 3) {
    const a = root(part.indices[t] ?? 0);
    for (const k of [1, 2]) parent[root(part.indices[t + k] ?? 0)] = a;
  }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < part.indices.length; t += 3) {
    const triangle = [...part.indices.subarray(t, t + 3)];
    const r = root(triangle[0] ?? 0);
    const list = groups.get(r) ?? [];
    list.push(...triangle);
    groups.set(r, list);
  }
  return [...groups.values()].map((list) => Uint32Array.from(list));
};

/** Keeps about `keep` (0 to 1) of the pieces, chosen evenly, each grown to cover for the rest. */
export const thin = (part: Part, keep: number): Part => {
  const pieces = components(part);
  if (pieces.length < 8) return simplify(part, Math.ceil(triangles(part) * keep));
  const step = 1 / keep;
  const grow = Math.min(1.8, Math.sqrt(step));
  const positions = new Float32Array(part.positions);
  const kept: number[] = [];
  for (let i = 0; i < pieces.length; i += step) {
    const piece = pieces[Math.floor(i)] as Uint32Array;
    const vertices = [...new Set(piece)];
    const centre = [0, 1, 2].map(
      (c) => vertices.reduce((s, v) => s + (part.positions[v * 3 + c] ?? 0), 0) / vertices.length,
    );
    for (const v of vertices)
      for (let c = 0; c < 3; c += 1) {
        const at = v * 3 + c;
        positions[at] = (centre[c] ?? 0) + ((part.positions[at] ?? 0) - (centre[c] ?? 0)) * grow;
      }
    kept.push(...piece);
  }
  return compact({ ...part, positions }, Uint32Array.from(kept));
};

type Point = readonly [number, number];

const cross = (o: Point, a: Point, b: Point): number =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Convex hull, counter-clockwise (Andrew's monotone chain). */
export const hull = (points: readonly Point[]): Point[] => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const half = (list: readonly Point[]): Point[] => {
    const out: Point[] = [];
    for (const p of list) {
      while (
        out.length >= 2 &&
        cross(out[out.length - 2] as Point, out[out.length - 1] as Point, p) <= 0
      )
        out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
};

/** A hull with at most `max` corners: the farthest point in each of `max` directions. */
export const coarseHull = (points: readonly Point[], max: number): Point[] => {
  const full = hull(points);
  if (full.length <= max) return full;
  const best = new Map<number, Point>();
  const centre = full.reduce<[number, number]>(
    (s, p) => [s[0] + p[0] / full.length, s[1] + p[1] / full.length],
    [0, 0],
  );
  for (const p of full) {
    const bin =
      Math.floor(
        ((Math.atan2(p[1] - centre[1], p[0] - centre[0]) + Math.PI) / (2 * Math.PI)) * max,
      ) % max;
    const old = best.get(bin);
    const far = (q: Point): number => Math.hypot(q[0] - centre[0], q[1] - centre[1]);
    if (old === undefined || far(p) > far(old)) best.set(bin, p);
  }
  return hull([...best.values()]);
};
