/**
 * Material colours of each 3D style (M5C.5, see styles.ts). An opacity of 0 leaves the
 * material out (the wooden model has open openings, no glass).
 */
import type { SolidMaterial } from "@grafita/views";

export interface MaterialLook {
  readonly color: number;
  readonly opacity: number;
  /** 0 mirror to 1 matte, for the realistic style (default 0.85). */
  readonly roughness?: number;
}

export type Palette = Readonly<Record<SolidMaterial, MaterialLook>>;

export const PORCELAIN: Palette = {
  wall: { color: 0xf4f4f2, opacity: 1 },
  slab: { color: 0xe9e9e6, opacity: 1 },
  floor: { color: 0xefefec, opacity: 1 },
  ceiling: { color: 0xf7f7f5, opacity: 1 },
  glass: { color: 0xbcd3e0, opacity: 0.35 },
  frame: { color: 0xe2e2de, opacity: 1 },
  furniture: { color: 0xfafafa, opacity: 1 },
  structure: { color: 0xeeeeeb, opacity: 1 },
  terrain: { color: 0xeef0ea, opacity: 1 },
  vegetation: { color: 0xf0f0ec, opacity: 1 },
  water: { color: 0xdde6ea, opacity: 1 },
};

export const SHADED: Palette = {
  wall: { color: 0xece6dc, opacity: 1 },
  slab: { color: 0xb9b6ae, opacity: 1 },
  floor: { color: 0xc8a27a, opacity: 1 },
  ceiling: { color: 0xf5f3ee, opacity: 1 },
  glass: { color: 0x9cc3d8, opacity: 0.35 },
  frame: { color: 0x8a6a4c, opacity: 1 },
  furniture: { color: 0xd9d4ca, opacity: 1 },
  structure: { color: 0xa9a9a4, opacity: 1 },
  terrain: { color: 0xa7b48a, opacity: 1 },
  vegetation: { color: 0x7f9a6a, opacity: 1 },
  water: { color: 0x8fc0d4, opacity: 1 },
};

/** Ref3D (M10.21): one grey for every volume, the light giving the tone of each face; dark glass. */
export const GREY: Palette = {
  wall: { color: 0xdedede, opacity: 1 },
  slab: { color: 0xdedede, opacity: 1 },
  floor: { color: 0xdedede, opacity: 1 },
  ceiling: { color: 0xdedede, opacity: 1 },
  glass: { color: 0x84888b, opacity: 0.6 },
  frame: { color: 0xc6c6c6, opacity: 1 },
  furniture: { color: 0xe6e6e6, opacity: 1 },
  structure: { color: 0xdedede, opacity: 1 },
  terrain: { color: 0xdedede, opacity: 1 },
  vegetation: { color: 0xd8d8d8, opacity: 1 },
  water: { color: 0xc9ced1, opacity: 1 },
};

/** RefMaquete A: white card, balsa frames, acrylic panes, foam terrain. */
export const PAPER: Palette = {
  wall: { color: 0xf6f3ec, opacity: 1 },
  slab: { color: 0xf1ede4, opacity: 1 },
  floor: { color: 0xf3efe6, opacity: 1 },
  ceiling: { color: 0xf6f3ec, opacity: 1 },
  glass: { color: 0xe4eeee, opacity: 0.28 },
  frame: { color: 0xd8b98a, opacity: 1 },
  furniture: { color: 0xfbf9f4, opacity: 1 },
  structure: { color: 0xefebe2, opacity: 1 },
  terrain: { color: 0xe8e4da, opacity: 1 },
  vegetation: { color: 0xeceadf, opacity: 1 },
  water: { color: 0xe0eaea, opacity: 1 },
};

/** RefMaquete B: dark wood standing, light wood lying, no glass. */
export const WOOD: Palette = {
  wall: { color: 0x7a4f33, opacity: 1 },
  slab: { color: 0xd9b88e, opacity: 1 },
  floor: { color: 0xdcbd94, opacity: 1 },
  ceiling: { color: 0xd9b88e, opacity: 1 },
  glass: { color: 0xffffff, opacity: 0 },
  frame: { color: 0x6b4429, opacity: 1 },
  furniture: { color: 0xc9a273, opacity: 1 },
  structure: { color: 0x6f472d, opacity: 1 },
  terrain: { color: 0xe0c49c, opacity: 1 },
  vegetation: { color: 0xb89468, opacity: 1 },
  water: { color: 0xead2ae, opacity: 1 },
};

/** RefRender: exposed concrete, light floor, wood, linen; glass that reflects a little. */
export const REALISTIC: Palette = {
  wall: { color: 0xe9e4da, opacity: 1, roughness: 0.9 },
  slab: { color: 0xa9a59d, opacity: 1, roughness: 0.85 },
  floor: { color: 0xd8c3a5, opacity: 1, roughness: 0.6 },
  ceiling: { color: 0xf3f0ea, opacity: 1, roughness: 0.95 },
  glass: { color: 0xc8dbe4, opacity: 0.22, roughness: 0.05 },
  frame: { color: 0x3d3a36, opacity: 1, roughness: 0.5 },
  furniture: { color: 0xcdb79b, opacity: 1, roughness: 0.7 },
  structure: { color: 0x9e9a92, opacity: 1, roughness: 0.85 },
  terrain: { color: 0x8e9a6e, opacity: 1, roughness: 1 },
  vegetation: { color: 0x5d7a45, opacity: 1, roughness: 0.9 },
  water: { color: 0x3f86a8, opacity: 1, roughness: 0.05 },
};
