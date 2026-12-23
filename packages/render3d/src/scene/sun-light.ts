/**
 * The sun light (M2.7 sun study): a directional light placed along the sun direction, far
 * enough to light the whole model, with a shadow box that just encloses it (tighter boxes give
 * sharper shadows). Below the horizon there is no sun and no shadow.
 *
 * Shadow acne (M5B.6): a shadow map stores, per texel, the depth of the first surface the sun
 * sees. A lit face compares its own depth with that texel, and rounding makes it fall a little
 * behind itself in stripes that crawl as the camera moves, which reads as two planes fighting.
 * The fix is to compare a little in front: `normalBias` moves the sample along the face
 * normal by about one texel of the shadow map (the texel is the box size / map size, in mm),
 * and `bias` adds a small constant depth margin.
 */
import type { Vec3 } from "@grafita/core";
import type { Sphere } from "./camera-math.ts";

export interface SunSetup {
  readonly position: Vec3;
  readonly target: Vec3;
  /** Half size of the square shadow box, in mm. */
  readonly halfSize: number;
  readonly far: number;
  readonly visible: boolean;
  /** Depth margin of the shadow test (shadow-map depth units). */
  readonly bias: number;
  /** Shift of the shadow test along the face normal, in mm (about 1.5 texels). */
  readonly normalBias: number;
}

/** Texels per side of the sun's shadow map (stage.ts uses the same size). */
export const SHADOW_MAP_SIZE = 2048;

export const sunSetup = (direction: Vec3, sphere: Sphere): SunSetup => {
  const reach = sphere.radius * 2;
  const { center } = sphere;
  return {
    position: {
      x: center.x + direction.x * reach,
      y: center.y + direction.y * reach,
      z: center.z + direction.z * reach,
    },
    target: center,
    halfSize: sphere.radius * 1.1,
    far: reach * 2,
    visible: direction.z > 0,
    bias: -0.0005,
    normalBias: ((sphere.radius * 2.2) / SHADOW_MAP_SIZE) * 1.5,
  };
};
