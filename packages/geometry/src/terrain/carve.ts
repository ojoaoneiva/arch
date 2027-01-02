/**
 * Holes in the ground (M11.12): the terrain's triangles without what lies inside some outlines
 * seen from above (a pool's basin). Each triangle a hole touches is cut in plan and what is left
 * triangulated again; the new corners take their height from the triangle's own plane, so the
 * ground around the hole keeps its shape.
 */
import type { Vec2 } from "@grafita/core";
import { triangulate, type Mesh } from "../polygon/mesh.ts";
import type { Ring } from "../polygon/polygon.ts";
import { differenceRings } from "../polygon/regions.ts";
import { upwardTriangle, type Point3 } from "./tin.ts";

interface Box {
  readonly min: Vec2;
  readonly max: Vec2;
}

const boxOf = (ring: Ring): Box => {
  const [xs, ys] = [ring.map((p) => p.x), ring.map((p) => p.y)];
  return {
    min: { x: Math.min(...xs), y: Math.min(...ys) },
    max: { x: Math.max(...xs), y: Math.max(...ys) },
  };
};

const touch = (a: Box, b: Box): boolean =>
  a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;

/** The height of the triangle's plane at (x, y): a weighted mean of its corners. */
const planeOf = ([a, b, c]: readonly [Point3, Point3, Point3]) => {
  const whole = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  return ({ x, y }: Vec2): number => {
    if (whole === 0) return a.z;
    const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / whole;
    const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / whole;
    return u * a.z + v * b.z + (1 - u - v) * c.z;
  };
};

const cornersOf = ({ positions, indices }: Mesh, t: number): [Point3, Point3, Point3] => {
  const at = (k: number): Point3 => {
    const i = (indices[t + k] ?? 0) * 3;
    return { x: positions[i] ?? 0, y: positions[i + 1] ?? 0, z: positions[i + 2] ?? 0 };
  };
  return [at(0), at(1), at(2)];
};

/** A surface seen from above (a terrain) without what is inside the holes. */
export const carveSurface = (mesh: Mesh, holes: readonly Ring[]): Mesh => {
  const cuts = holes.filter((h) => h.length >= 3).map((ring) => ({ ring, box: boxOf(ring) }));
  if (cuts.length === 0) return mesh;
  const positions = [...mesh.positions];
  const indices: number[] = [];
  for (let t = 0; t + 2 < mesh.indices.length; t += 3) {
    const corners = cornersOf(mesh, t);
    const box = boxOf(corners);
    const near = cuts.filter((cut) => touch(cut.box, box)).map(({ ring }) => [ring]);
    if (near.length === 0) {
      indices.push(...mesh.indices.slice(t, t + 3));
      continue;
    }
    const height = planeOf(corners);
    for (const [outer = [], ...inner] of differenceRings(corners, near)) {
      const points = [outer, ...inner].flat().map((p) => ({ ...p, z: height(p) }));
      const faces = triangulate(outer, inner);
      const start = positions.length / 3;
      positions.push(...points.flatMap((p) => [p.x, p.y, p.z]));
      for (let i = 0; i + 2 < faces.length; i += 3) {
        const [a = 0, b = 0, c = 0] = faces.slice(i, i + 3);
        indices.push(...upwardTriangle(points, [a, b, c]).map((k) => start + k));
      }
    }
  }
  return { positions, indices };
};
