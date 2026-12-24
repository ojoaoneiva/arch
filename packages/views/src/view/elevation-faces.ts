/**
 * The faces of an elevation (M5C.13, "Fachadas · referência principal"): the walls white, the
 * glass #ebeff0 and the frames a middle grey, each face filled where it shows. Lines alone
 * cannot tell glass from wall; the reference reads by its fills.
 *
 * Which faces show: a solid's triangles turn counter-clockwise around their outward normal, so
 * a triangle that faces the viewer turns counter-clockwise on the drawing (s to the right, z up,
 * the viewer looking along +t), and its signed area there is positive. Those triangles are
 * painted from the farthest to the nearest (painter's order), so a nearer face covers a farther
 * one; the visible edges are drawn over all of them.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive, FillTone } from "../primitives/primitives.ts";
import type { SolidMaterial } from "../solids/solids.ts";
import type { Point3 } from "./section-frame.ts";

type Tri = readonly [Point3, Point3, Point3];

export interface Face {
  readonly source: ElementId;
  readonly ring: readonly Vec2[];
  readonly tone: FillTone;
  /** The face's middle depth, for the painter's order. */
  readonly depth: number;
}

const TONE: Partial<Record<SolidMaterial, FillTone>> = {
  wall: "facade",
  slab: "facade",
  structure: "facade",
  glass: "glass",
  frame: "frame",
};

const facing = ([a, b, c]: Tri): boolean =>
  (b.s - a.s) * (c.z - a.z) - (c.s - a.s) * (b.z - a.z) > 1e-6;

/** The face a triangle paints, when it is of a painted material, faces the viewer and lies
 * wholly within the view's depth. */
export const facadeFace = (
  source: ElementId,
  material: SolidMaterial,
  tri: Tri,
  depth: number,
): Face | undefined => {
  const tone = TONE[material];
  if (tone === undefined || !facing(tri)) return undefined;
  if (tri.some((p) => p.t < 0 || p.t > depth)) return undefined;
  return {
    source,
    ring: tri.map((p) => ({ x: p.s, y: p.z })),
    tone,
    depth: (tri[0].t + tri[1].t + tri[2].t) / 3,
  };
};

/** The faces as fills, the farthest first. */
export const faceFills = (faces: readonly Face[]): DrawingPrimitive[] =>
  [...faces]
    .sort((a, b) => b.depth - a.depth)
    .map((f) => ({ kind: "fill", source: f.source, ring: f.ring, tone: f.tone, style: "detail" }));
