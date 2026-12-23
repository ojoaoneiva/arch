/**
 * The 3D display styles (M2.7, doc 08): porcelain (matte white volumes with dark edges, the
 * default for studying a project), shaded (soft colours per material) and wireframe (edges only).
 * Colours live here, not in the model: the same solids render in any style.
 */
import type { SolidMaterial } from "@grafita/views";

export type Style3d = "porcelain" | "shaded" | "wireframe";

export interface MaterialLook {
  readonly color: number;
  readonly opacity: number;
}

const PORCELAIN: Readonly<Record<SolidMaterial, MaterialLook>> = {
  wall: { color: 0xf4f4f2, opacity: 1 },
  slab: { color: 0xe9e9e6, opacity: 1 },
  floor: { color: 0xefefec, opacity: 1 },
  ceiling: { color: 0xf7f7f5, opacity: 1 },
  glass: { color: 0xbcd3e0, opacity: 0.35 },
  frame: { color: 0xe2e2de, opacity: 1 },
  furniture: { color: 0xfafafa, opacity: 1 },
  structure: { color: 0xeeeeeb, opacity: 1 },
  terrain: { color: 0xeef0ea, opacity: 1 },
};

const SHADED: Readonly<Record<SolidMaterial, MaterialLook>> = {
  wall: { color: 0xece6dc, opacity: 1 },
  slab: { color: 0xb9b6ae, opacity: 1 },
  floor: { color: 0xc8a27a, opacity: 1 },
  ceiling: { color: 0xf5f3ee, opacity: 1 },
  glass: { color: 0x9cc3d8, opacity: 0.35 },
  frame: { color: 0x8a6a4c, opacity: 1 },
  furniture: { color: 0xd9d4ca, opacity: 1 },
  structure: { color: 0xa9a9a4, opacity: 1 },
  terrain: { color: 0xa7b48a, opacity: 1 },
};

export const lookOf = (style: Style3d, material: SolidMaterial): MaterialLook =>
  (style === "shaded" ? SHADED : PORCELAIN)[material];

/** Edges are drawn in every style; wireframe draws nothing else. */
export const EDGE_COLOR = 0x2b302f;
/** Faces meeting at more than this angle show an edge (a flat floor shows none). */
export const EDGE_ANGLE_DEG = 25;
