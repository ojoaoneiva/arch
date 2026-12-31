/**
 * Where the camera goes (M2.7): fitting the model in view and the standard views of the view
 * cube. Pure numbers, so they are tested without a GPU.
 *
 * Geometry notes:
 * - The model is enclosed in a sphere (centre and radius of its bounding box). A perspective
 *   camera with vertical field of view f sees the whole sphere from distance r / sin(f/2).
 * - Standard views look at the centre from a direction: "top" from +Z, "front" from the south
 *   (the side opposite the project's north), the isometric from south-east and above.
 */
import { vec3, type Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";

export interface Bounds {
  readonly min: Vec3;
  readonly max: Vec3;
}

/** Smallest and largest value of one axis (0 = x, 1 = y, 2 = z) over every vertex. */
const axisRange = (solids: readonly Solid[], axis: number): readonly [number, number] => {
  let low = Infinity;
  let high = -Infinity;
  for (const solid of solids) {
    const p = solid.mesh.positions;
    for (let i = axis; i < p.length; i += 3) {
      low = Math.min(low, p[i] as number);
      high = Math.max(high, p[i] as number);
    }
  }
  return [low, high];
};

export const boundsOf = (solids: readonly Solid[]): Bounds | undefined => {
  const [x0, x1] = axisRange(solids, 0);
  if (!Number.isFinite(x0)) return undefined;
  const [y0, y1] = axisRange(solids, 1);
  const [z0, z1] = axisRange(solids, 2);
  return { min: vec3(x0, y0, z0), max: vec3(x1, y1, z1) };
};

export interface Sphere {
  readonly center: Vec3;
  readonly radius: number;
}

/**
 * Near and far planes for a perspective camera `distance` mm from what it orbits (M5B.6): near
 * at 1/100 of the distance (at least 5 mm), far beyond the whole model seen from there.
 */
export const depthRange = (distance: number, radius: number): { near: number; far: number } => ({
  near: Math.max(5, distance / 100),
  far: distance + radius * 4,
});

/** The sphere around the bounds; a 10 m sphere at the origin for an empty model. */
export const sphereOf = (bounds: Bounds | undefined): Sphere => {
  if (bounds === undefined) return { center: vec3(0, 0, 0), radius: 5000 };
  const { min, max } = bounds;
  const center = vec3((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2);
  const radius = Math.max(Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2, 500);
  return { center, radius };
};

export type ViewPreset = "top" | "front" | "back" | "left" | "right" | "iso" | "maquette";

/** Unit direction from the target towards the camera, with north turned by `north` radians. */
export const presetDirection = (preset: ViewPreset, north: number): Vec3 => {
  const turn = (x: number, y: number, z: number): Vec3 => {
    const c = Math.cos(north);
    const s = Math.sin(north);
    const len = Math.hypot(x, y, z);
    return vec3((x * c - y * s) / len, (x * s + y * c) / len, z / len);
  };
  switch (preset) {
    case "top":
      return vec3(0, -1e-6, 1);
    // A maquette is looked at from above, like on a table (M10.16).
    case "maquette":
      return turn(-0.62, -1, 0.92);
    case "front":
      return turn(0, -1, 0);
    case "back":
      return turn(0, 1, 0);
    case "left":
      return turn(-1, 0, 0);
    case "right":
      return turn(1, 0, 0);
    case "iso":
      // The three axes equally tilted: the camera 35.264 degrees above the horizon (M10.20).
      return turn(1, -1, 1);
  }
};

/**
 * Camera distance that shows the whole sphere with vertical field of view `fovDeg`. In a view
 * narrower than tall (aspect < 1) the horizontal field is the smaller one, tan(h/2) = aspect ·
 * tan(f/2), so that one decides.
 */
export const fitDistance = (sphere: Sphere, fovDeg: number, aspect = 1): number => {
  const half = (fovDeg * Math.PI) / 180 / 2;
  const horizontal = Math.atan(Math.tan(half) * aspect);
  return sphere.radius / Math.sin(Math.min(half, horizontal));
};
