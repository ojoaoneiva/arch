/**
 * The sun light (M2.7 sun study): a directional light placed along the sun direction, far
 * enough to light the whole model, with a shadow box that just encloses it (tighter boxes give
 * sharper shadows). Below the horizon there is no sun and no shadow.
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
}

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
  };
};
