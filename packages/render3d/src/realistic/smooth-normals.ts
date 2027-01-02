/**
 * Rounded shading for imported meshes (M11.15). A file brings a curved arm as many flat facets;
 * shaded one by one they show. Where facets meet at a small angle each corner takes the mean of
 * their normals, so light runs across them; at a sharp edge (a table's) they stay apart.
 */

/** Facets that turn less than this (cosine of 38°) belong to one surface. */
const CREASE = Math.cos((38 * Math.PI) / 180);
/** Corners closer than a tenth of a millimetre are the same. */
const PER_METRE = 10_000;
const SPAN = 2 ** 17;
const cell = (v: number): number => ((Math.round(v * PER_METRE) % SPAN) + SPAN) % SPAN;

interface Corners {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
}

/** The corners at each point, as indices of vertices. */
const meeting = ({ positions: p }: Corners): ReadonlyMap<number, readonly number[]> => {
  const at = new Map<number, number[]>();
  for (let i = 0; i < p.length; i += 3) {
    const key = (cell(p[i] ?? 0) * SPAN + cell(p[i + 1] ?? 0)) * SPAN + cell(p[i + 2] ?? 0);
    const found = at.get(key);
    if (found === undefined) at.set(key, [i]);
    else found.push(i);
  }
  return at;
};

const dot = (n: Float32Array, a: number, b: number): number =>
  (n[a] ?? 0) * (n[b] ?? 0) + (n[a + 1] ?? 0) * (n[b + 1] ?? 0) + (n[a + 2] ?? 0) * (n[b + 2] ?? 0);

/** Faces drawn on both sides have opposite normals: either side counts as the same surface. */
const mean = (n: Float32Array, of: number, others: readonly number[]): number[] => {
  const sum = [0, 0, 0];
  for (const other of others) {
    const d = dot(n, of, other);
    if (Math.abs(d) < CREASE) continue;
    for (let k = 0; k < 3; k += 1) sum[k] = (sum[k] ?? 0) + Math.sign(d) * (n[other + k] ?? 0);
  }
  const length = Math.hypot(...sum) || 1;
  return sum.map((v) => v / length);
};

/** Corners beyond this at one point (a fan's tip) keep their own normals: no visible gain. */
const CROWD = 64;

export const smoothNormals = (corners: Corners): Float32Array => {
  const { normals } = corners;
  const out = normals.slice();
  for (const group of meeting(corners).values())
    if (group.length <= CROWD) for (const i of group) out.set(mean(normals, i, group), i);
  return out;
};
