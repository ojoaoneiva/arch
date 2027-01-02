/**
 * Panes that lie on one plane (M11.9): a glazed facade is many windows, and one mirror serves
 * them all. The largest planes are the ones worth a mirror.
 */
import type { Solid } from "@grafita/views";
import { METRES_PER_MM, toScene } from "./realistic-geometry.ts";
import { vec3 } from "@grafita/core";

export interface GlassPlane {
  readonly key: string;
  /** In the scene (metres, Y up): a unit vector across the glass, and a point on it. */
  readonly normal: readonly [number, number, number];
  readonly point: readonly [number, number, number];
}

type Triple = readonly [number, number, number];

const triangle = (
  { mesh: { positions: p, indices } }: Solid,
  t: number,
): [Triple, Triple, Triple] => {
  const at = (k: number): Triple => {
    const i = (indices[t + k] ?? 0) * 3;
    return [p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0];
  };
  return [at(0), at(1), at(2)];
};

const cross = ([a, b, c]: readonly [Triple, Triple, Triple]): Triple => {
  const from = (q: Triple): Triple => [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
  const u = from(b);
  const v = from(c);
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};

/** The pane's plane, from its largest face; the same from either side. */
export const planeOfPane = (solid: Solid): (GlassPlane & { readonly area: number }) | undefined => {
  let best: { readonly n: Triple; readonly at: Triple; readonly size: number } | undefined;
  for (let t = 0; t + 2 < solid.mesh.indices.length; t += 3) {
    const corners = triangle(solid, t);
    const n = cross(corners);
    const size = Math.hypot(...n);
    if (best === undefined || size > best.size * 1.001) best = { n, at: corners[0], size };
  }
  if (best === undefined || best.size === 0) return undefined;
  const { n, at, size } = best;
  const first = n.find((v) => Math.abs(v) > size * 1e-3) ?? 1;
  const unit = n.map((v) => v / size / Math.sign(first)) as unknown as Triple;
  const away = unit[0] * at[0] + unit[1] * at[1] + unit[2] * at[2];
  // Panes up to 5 cm apart (a sliding leaf behind another) count as one plane.
  const key = [...unit.map((v) => (v + 0).toFixed(2)), (away / 50).toFixed(0)].join(":");
  const normal = toScene(vec3(...unit)).map((v) => v / METRES_PER_MM) as unknown as Triple;
  return { key, normal, point: toScene(vec3(...at)), area: size };
};

/** The planes with most glass, largest first. */
export const largestPanes = (solids: readonly Solid[], count: number): readonly string[] => {
  const areas = new Map<string, number>();
  for (const solid of solids) {
    if (solid.material !== "glass" || count === 0) continue;
    const plane = planeOfPane(solid);
    if (plane !== undefined) areas.set(plane.key, (areas.get(plane.key) ?? 0) + plane.area);
  }
  return [...areas]
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key]) => key);
};
