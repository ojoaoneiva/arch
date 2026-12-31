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
import type { Solid, SolidMaterial } from "../solids/solids.ts";
import type { Point3 } from "./section-frame.ts";

export interface Face {
  readonly source: ElementId;
  readonly ring: readonly Vec2[];
  readonly tone: FillTone;
  /** The face's middle depth, for the painter's order. */
  readonly depth: number;
}

type Tones = Partial<Record<SolidMaterial, FillTone>>;

const FACADE: Tones = {
  wall: "facade",
  slab: "facade",
  structure: "facade",
  glass: "glass",
  frame: "frame",
};

/** Behind a joined cut (M10.24) the rooms read as floor, their furniture over them. */
const SECTION: Tones = {
  wall: "room",
  slab: "room",
  structure: "room",
  floor: "room",
  ceiling: "room",
  glass: "glass",
  frame: "frame",
  furniture: "object",
};

/** Twice the signed area on the drawing: positive when the face turns to the viewer. */
const turning = (points: readonly Point3[]): number =>
  points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length] as Point3;
    return sum + p.s * q.z - q.s * p.z;
  }, 0);

/** The face a clipped triangle paints, when its material is painted and it faces the viewer. */
export const facadeFace = (
  { source, material }: Solid,
  points: readonly Point3[],
  where: "facade" | "section",
): Face | undefined => {
  const tone = (where === "facade" ? FACADE : SECTION)[material];
  if (tone === undefined || points.length < 3 || turning(points) <= 1e-6) return undefined;
  return {
    source,
    ring: points.map((p) => ({ x: p.s, y: p.z })),
    tone,
    depth: points.reduce((sum, p) => sum + p.t, 0) / points.length,
  };
};

const byDepth = (faces: readonly Face[]): readonly Face[] =>
  [...faces].sort((a, b) => b.depth - a.depth);

const fillOf = (f: Face): DrawingPrimitive => ({
  kind: "fill",
  source: f.source,
  ring: f.ring,
  tone: f.tone,
  style: "detail",
});

/** The faces as fills, the farthest first. */
export const faceFills = (faces: readonly Face[]): DrawingPrimitive[] => byDepth(faces).map(fillOf);

const middle = ({ ring, depth }: Face): Point3 => ({
  s: ring.reduce((sum, p) => sum + p.x, 0) / ring.length,
  z: ring.reduce((sum, p) => sum + p.y, 0) / ring.length,
  t: depth,
});

/** The faces whose middle nothing hides. */
export const facesSeen = (faces: readonly Face[], hidden: (p: Point3) => boolean): Face[] =>
  faces.filter((f) => !hidden(middle(f)));

/**
 * The faces behind a joined cut. Rooms are one tone, so their order does not matter: they go
 * first; glass, frames and furniture follow where nothing stands in front of their middle (a
 * floor's long triangles have no one depth to sort them by).
 */
export const sectionFills = (
  faces: readonly Face[],
  hidden: (p: Point3) => boolean,
): DrawingPrimitive[] => {
  const rooms = faces.filter((f) => f.tone === "room");
  const others = faces.filter((f) => f.tone !== "room" && !hidden(middle(f)));
  return [...rooms, ...byDepth(others)].map(fillOf);
};
