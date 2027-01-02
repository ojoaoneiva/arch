/**
 * The pens of a section or elevation (M5B.8, the design's reference boards): only what is built
 * (walls, slabs, structure, terrain) is filled where the plane cuts it; doors, windows and
 * furniture keep their outline, thin and grey, whether cut or seen beyond.
 */
import { DEVICE, ROOM, type Model } from "@grafita/core";
import type { LineStyle } from "../primitives/primitives.ts";
import type { Solid, SolidMaterial } from "../solids/solids.ts";

const MASSIVE: ReadonlySet<SolidMaterial> = new Set([
  "wall",
  "slab",
  "floor",
  "ceiling",
  "structure",
  "terrain",
]);

const PEN: Partial<Record<SolidMaterial, LineStyle>> = {
  glass: "opening",
  frame: "opening",
  furniture: "object",
  vegetation: "object",
  water: "object",
};

/** Whether the section fills this solid where its plane cuts it. */
export const isMassive = (solid: Solid): boolean => MASSIVE.has(solid.material);

/** The pen of a solid's edges seen beyond the plane, and of a light solid's cut outline. */
export const penOf = (solid: Solid): LineStyle => PEN[solid.material] ?? "beyond";

/** A room's finish skins are a 3D finish only: in a section they would double the walls. */
export const drawnInSection = (model: Model, solid: Solid): boolean => {
  const kind = model.elements.get(solid.source)?.kind;
  // A luminaire's body is for the 3D view (M11.6): a drawing has its symbol.
  return kind !== ROOM && kind !== DEVICE;
};
