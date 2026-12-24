/**
 * The 3D display styles (M2.7, M5C.5, ADR-056, doc 08). Colours, light and background live
 * here, not in the model: the same solids render in any style.
 *
 * - `grey`, the default (Ref3D): one grey per face direction, lit from the camera's upper left
 *   so the roof reads light, the facade medium and the side dark; thin black edges, a thicker
 *   outline, translucent glass, a flat shadow on the ground, white background.
 * - `model-paper` (RefMaquete A): white paper, balsa frames, acrylic glass, foam terrain; one
 *   warm studio light on a black background.
 * - `model-wood` (RefMaquete B): dark wood standing pieces, light wood slabs and base; open
 *   openings (no glass); diffuse warm light with a long shadow, warm grey background.
 * - `realistic` (RefRender): the library finishes in physical materials, a warm low sun with
 *   soft shadows and a sky; no drawn edges.
 * - `wireframe`: edges only. `porcelain` and `shaded` are the M2 styles, still read from
 *   saved views.
 */
import type { SolidMaterial } from "@grafita/views";
import { GREY, PAPER, PORCELAIN, REALISTIC, SHADED, WOOD } from "./style-palettes.ts";

export const STYLES_3D = [
  "grey",
  "model-paper",
  "model-wood",
  "realistic",
  "wireframe",
  "porcelain",
  "shaded",
] as const;
export type Style3d = (typeof STYLES_3D)[number];

export interface MaterialLook {
  readonly color: number;
  readonly opacity: number;
  /** 0 mirror to 1 matte, for the realistic style (default 0.85). */
  readonly roughness?: number;
}

export type Palette = Readonly<Record<SolidMaterial, MaterialLook>>;

export interface LightLook {
  readonly ambient: number;
  readonly sky: number;
  readonly ground: number;
  readonly hemisphere: number;
  /** A light that follows the camera, from its upper left (one grey per face direction). */
  readonly key: number;
  readonly sun: number;
  readonly sunColor: number;
  /** A light that shines even with the sun off, from this fixed direction (the studio lamp). */
  readonly studio?: { readonly x: number; readonly y: number; readonly z: number };
  /** Blur of the shadow edge, in shadow-map texels. */
  readonly softness: number;
}

export interface StyleLook {
  readonly palette: Palette;
  /** The library finish colours replace the palette's. */
  readonly finishes: boolean;
  /** lambert: matte; standard: physical (PBR). Both take one tone per face. */
  readonly surface: "lambert" | "standard";
  /** Top and bottom of the background (a gradient when they differ). */
  readonly background: readonly [number, number];
  /** Edges drawn by the edge pass; undefined draws none. */
  readonly edges: { readonly color: number; readonly strength: number } | undefined;
  readonly light: LightLook;
}

const LIGHT: LightLook = {
  ambient: 0.3,
  sky: 0xffffff,
  ground: 0xd8d6cf,
  hemisphere: 1.4,
  key: 0,
  sun: 1.6,
  sunColor: 0xffffff,
  softness: 1,
};

/** The edge colour of the M2 styles and wireframe. */
export const EDGE_COLOR = 0x2b302f;
const EDGES = { color: EDGE_COLOR, strength: 0.92 };

const LOOKS: Readonly<Record<Style3d, StyleLook>> = {
  grey: {
    palette: GREY,
    finishes: false,
    surface: "lambert",
    background: [0xffffff, 0xffffff],
    edges: { color: 0x111111, strength: 0.95 },
    light: { ...LIGHT, ambient: 0.9, hemisphere: 0.5, key: 1.9, sun: 0.3 },
  },
  "model-paper": {
    palette: PAPER,
    finishes: false,
    surface: "lambert",
    background: [0x0b0b0b, 0x0b0b0b],
    edges: { color: 0x8c877c, strength: 0.55 },
    light: {
      ...LIGHT,
      ambient: 0.35,
      sky: 0xfff4e2,
      ground: 0x6a6158,
      hemisphere: 1.0,
      sun: 2.6,
      sunColor: 0xffe6c4,
      studio: { x: -0.45, y: -0.55, z: 0.7 },
      softness: 3,
    },
  },
  "model-wood": {
    palette: WOOD,
    finishes: false,
    surface: "lambert",
    background: [0xc9c3ba, 0x8f8981],
    edges: { color: 0x3b2a1e, strength: 0.45 },
    light: {
      ...LIGHT,
      ambient: 0.35,
      sky: 0xfff3e0,
      ground: 0x9a8d7c,
      hemisphere: 0.9,
      sun: 1.5,
      sunColor: 0xffe3bd,
      studio: { x: -0.7, y: -0.5, z: 0.35 },
      softness: 4,
    },
  },
  realistic: {
    palette: REALISTIC,
    finishes: true,
    surface: "standard",
    background: [0xb9d1e6, 0xeef1ee],
    edges: undefined,
    light: {
      ...LIGHT,
      ambient: 0.15,
      sky: 0xdce8f2,
      ground: 0xb4a894,
      hemisphere: 0.9,
      sun: 3.2,
      sunColor: 0xffe8c8,
      studio: { x: -0.6, y: -0.7, z: 0.4 },
      softness: 5,
    },
  },
  wireframe: {
    palette: PORCELAIN,
    finishes: false,
    surface: "lambert",
    background: [0xf3f4f3, 0xf3f4f3],
    edges: undefined,
    light: LIGHT,
  },
  porcelain: {
    palette: PORCELAIN,
    finishes: false,
    surface: "lambert",
    background: [0xf3f4f3, 0xf3f4f3],
    edges: EDGES,
    light: LIGHT,
  },
  shaded: {
    palette: SHADED,
    finishes: true,
    surface: "lambert",
    background: [0xf3f4f3, 0xf3f4f3],
    edges: EDGES,
    light: LIGHT,
  },
};

export const styleLook = (style: Style3d): StyleLook => LOOKS[style];

export const lookOf = (style: Style3d, material: SolidMaterial): MaterialLook =>
  LOOKS[style].palette[material];

/** Faces meeting at more than this angle show an edge in wireframe (a flat floor shows none). */
export const EDGE_ANGLE_DEG = 25;
