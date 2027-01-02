/**
 * Geometry of the realistic render (M5C.16, ADR-059), as plain arrays.
 *
 * Axes: the model is in millimetres with Z up; the realistic scene is in metres with Y up, the
 * axes three.js's sky, trees and post effects expect. The change is a quarter turn about X and
 * a scale: (x, y, z) mm → (x, z, −y) / 1000 m. North (+y) becomes −z, so the plan is not
 * mirrored.
 *
 * Texture coordinates: the solids have none, so each triangle takes them from the plane it
 * faces most ("box" or tri-planar projection). A wall facing x is textured by (z, y), a floor
 * by (x, z), and so on, in metres: a texture of `size` metres repeats every `size` metres, the
 * same on every face. Triangles do not share vertices, so each keeps its own flat normal and
 * coordinates (a box's corner does not blend two faces).
 */
import type { Vec3 } from "@grafita/core";
import type { Mesh } from "@grafita/geometry";
import { smoothNormals } from "./smooth-normals.ts";

export const METRES_PER_MM = 0.001;

/** A model point (mm, Z up) in the realistic scene (m, Y up). */
export const toScene = (p: Vec3): readonly [number, number, number] => [
  p.x * METRES_PER_MM,
  p.z * METRES_PER_MM,
  -p.y * METRES_PER_MM,
];

export interface SceneGeometry {
  /** Three values per vertex, three vertices per triangle, nothing shared. */
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  /** Two values per vertex, in metres along the projected plane. */
  readonly uvs: Float32Array;
}

const corner = (mesh: Mesh, index: number): readonly [number, number, number] => {
  const p = mesh.positions;
  const i = index * 3;
  return toScene({ x: p[i] as number, y: p[i + 1] as number, z: p[i + 2] as number });
};

type Triple = readonly [number, number, number];

const normalOf = (a: Triple, b: Triple, c: Triple): Triple => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const length = Math.hypot(nx, ny, nz) || 1;
  return [nx / length, ny / length, nz / length];
};

/** The two axes of the plane a normal faces most (0 = x, 1 = y, 2 = z). */
export const projectionAxes = (normal: Triple): readonly [number, number] => {
  const [ax, ay, az] = normal.map(Math.abs) as unknown as Triple;
  if (ax >= ay && ax >= az) return [2, 1];
  if (ay >= az) return [0, 2];
  return [0, 1];
};

/** A solid's mesh in the scene's axes, with flat normals and box-projected coordinates. */
const flatGeometry = (mesh: Mesh): SceneGeometry => {
  const count = mesh.indices.length;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  for (let t = 0; t + 2 < count; t += 3) {
    const points = [0, 1, 2].map((k) => corner(mesh, mesh.indices[t + k] as number));
    const [a, b, c] = points as [Triple, Triple, Triple];
    const normal = normalOf(a, b, c);
    const [u, v] = projectionAxes(normal);
    points.forEach((point, k) => {
      positions.set(point, (t + k) * 3);
      normals.set(normal, (t + k) * 3);
      uvs.set([point[u] as number, point[v] as number], (t + k) * 2);
    });
  }
  return { positions, normals, uvs };
};

/** As `flatGeometry`, and rounded where `smooth`: an imported sofa's facets read as one surface. */
export const sceneGeometry = (mesh: Mesh, smooth = false): SceneGeometry => {
  const flat = flatGeometry(mesh);
  return smooth ? { ...flat, normals: smoothNormals(flat) } : flat;
};

/** Total area (m²) of the triangles that face up (normal y above `minUp`). */
export const upwardArea = (geometry: SceneGeometry, minUp: number): number => {
  let area = 0;
  forEachUpward(geometry, minUp, (_a, _b, _c, triangle) => {
    area += triangle;
  });
  return area;
};

/** Calls `visit` with the corners and the area of each upward triangle. */
export const forEachUpward = (
  geometry: SceneGeometry,
  minUp: number,
  visit: (a: Triple, b: Triple, c: Triple, area: number) => void,
): void => {
  const { positions: p, normals: n } = geometry;
  const at = (i: number): Triple => [p[i] as number, p[i + 1] as number, p[i + 2] as number];
  for (let i = 0; i + 8 < p.length; i += 9) {
    if ((n[i + 1] as number) < minUp) continue;
    const [a, b, c] = [at(i), at(i + 3), at(i + 6)];
    const cross = normalLength(a, b, c);
    visit(a, b, c, cross / 2);
  }
};

const normalLength = (a: Triple, b: Triple, c: Triple): number => {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
};
