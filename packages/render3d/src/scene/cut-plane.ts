/**
 * The cut plane of the 3D view (M5C.6, ADR-057): a plane across the model that hides what is
 * on one side of it, so the inside shows. It is view state (rule 1): moving it changes no
 * element.
 *
 * Geometry note: a plane is written n · p + c = 0, with n its unit normal; points where
 * n · p + c is negative are hidden. Longitudinal cuts run along the model's length (the x
 * axis) and keep what lies north of them (larger y); transversal cuts run across (along y)
 * and keep what lies east (larger x); a horizontal cut keeps what lies below it, as a plan
 * does. `position` is where the plane crosses its axis, in model millimetres.
 */
import type { Vec3 } from "@grafita/core";
import type { Bounds } from "./camera-math.ts";

export const CUT_DIRECTIONS = ["longitudinal", "transversal", "horizontal"] as const;
export type CutDirection = (typeof CUT_DIRECTIONS)[number];

export interface Cut3d {
  readonly direction: CutDirection;
  readonly position: number;
}

export interface CutPlane {
  readonly normal: Vec3;
  readonly constant: number;
}

const AXIS = { longitudinal: "y", transversal: "x", horizontal: "z" } as const;

/** Where the plane can stand along its axis: across the model's bounds. */
export const cutRange = (
  direction: CutDirection,
  bounds: Bounds,
): { readonly min: number; readonly max: number } => {
  const axis = AXIS[direction];
  return { min: bounds.min[axis], max: bounds.max[axis] };
};

/** The plane of a cut; what is on its negative side is hidden. */
export const cutPlaneOf = ({ direction, position }: Cut3d): CutPlane => {
  if (direction === "horizontal") return { normal: { x: 0, y: 0, z: -1 }, constant: position };
  const normal = direction === "longitudinal" ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  return { normal, constant: -position };
};

/** Whether a point is kept (on the plane or on its visible side). */
export const keeps = (plane: CutPlane, p: Vec3): boolean =>
  plane.normal.x * p.x + plane.normal.y * p.y + plane.normal.z * p.z + plane.constant >= -1e-6;

/** A cut in the middle of the model, the first place the plane appears. */
export const middleCut = (direction: CutDirection, bounds: Bounds): Cut3d => {
  const { min, max } = cutRange(direction, bounds);
  return { direction, position: (min + max) / 2 };
};
