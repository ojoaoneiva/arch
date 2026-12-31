/**
 * One-point perspective from the cut plane (M10.23, ADR-073). The section is a sheet of glass
 * laid on the cut: what it cuts stays on it at its true size, what lies behind is seen through
 * it, shrinking towards the vanishing point. With the viewer a distance D in front of the plane
 * and a point at depth t behind it:
 *
 *   k  = D / (D + t)            on the plane t = 0, so k = 1: true size
 *   s' = s0 + (s − s0) · k
 *   z' = z0 + (z − z0) · k
 *   t' = t · k                  keeps straight lines straight and who stands in front
 *
 * Everything in front of the plane must be clipped away before this (k grows without limit as t
 * goes to −D). Depth is squeezed far away, so the slack used to compare depths is squeezed the
 * same: dt'/dt = k².
 */
import type { Vec2, View } from "@grafita/core";
import type { Solid } from "../solids/solids.ts";
import { sectionFrame, type Point3, type SectionFrame } from "./section-frame.ts";

export interface Perspective {
  readonly vanish: Vec2;
  readonly distance: number;
}

/** The viewer stands this many times the drawing's largest dimension away. */
const DISTANCE_FACTOR = 1.5;
/** The vanishing point's height, as a share of the building's: low, as in the references. */
const VANISH_HEIGHT = 0.2;
const MIN_DISTANCE = 1000;

export interface Extents {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** What the section shows of the building, across and up; the site does not count. */
const extentsOf = (solids: readonly Solid[], frame: SectionFrame): Extents | undefined => {
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { material, mesh } of solids) {
    if (material === "terrain" || material === "vegetation") continue;
    const p = mesh.positions;
    for (let i = 0; i + 2 < p.length; i += 3) {
      const at = frame.project(p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0);
      left = Math.min(left, at.s);
      right = Math.max(right, at.s);
      bottom = Math.min(bottom, at.z);
      top = Math.max(top, at.z);
    }
  }
  return left > right ? undefined : { left, right, bottom, top };
};

/** The view's perspective with its defaults filled in; undefined for an orthogonal one. */
export const perspectiveOf = (view: View, solids: readonly Solid[]): Perspective | undefined => {
  const { perspective, line } = view;
  if (perspective === undefined || line === undefined) return undefined;
  const box = extentsOf(solids, sectionFrame(line));
  if (box === undefined) return undefined;
  const width = box.right - box.left;
  const height = box.top - box.bottom;
  return {
    vanish: perspective.vanish ?? {
      x: (box.left + box.right) / 2,
      y: box.bottom + height * VANISH_HEIGHT,
    },
    distance: Math.max(
      MIN_DISTANCE,
      perspective.distance ?? DISTANCE_FACTOR * Math.max(width, height),
    ),
  };
};

export type Warp = (p: Point3) => Point3;

/** The transformation above; points must not be in front of the plane. */
export const warpOf = ({ vanish, distance }: Perspective): Warp => {
  return ({ s, z, t }) => {
    const k = distance / (distance + t);
    return { s: vanish.x + (s - vanish.x) * k, z: vanish.y + (z - vanish.y) * k, t: t * k };
  };
};

/** How much a small depth difference at t' shrank: k², with k = 1 − t'/D. */
export const squeezeAt = ({ distance }: Perspective) => {
  return (t: number): number => (1 - t / distance) ** 2;
};
