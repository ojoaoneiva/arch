/** What a 3D style is made of (M5C.5, M10.21, M10.19): its colours, lines, light and faces. */
import type { PlantFamily, SolidMaterial } from "@grafita/views";
import type { Palette } from "./style-palettes.ts";

export interface LightLook {
  readonly ambient: number;
  readonly sky: number;
  readonly ground: number;
  readonly hemisphere: number;
  /** A light that follows the camera, from its upper left (one grey per face direction). */
  readonly key: number;
  /** The same light while the sun is off, when it alone tells the faces apart. */
  readonly keyAlone?: number;
  readonly sun: number;
  readonly sunColor: number;
  /** A light that shines even with the sun off, from this fixed direction (the studio lamp). */
  readonly studio?: { readonly x: number; readonly y: number; readonly z: number };
  /** Blur of the shadow edge, in shadow-map texels. */
  readonly softness: number;
}

/**
 * One class of drawn line (M10.21): its colour and how far the pixel goes towards it. A
 * `relative` line darkens the face it lies on (its colour multiplies the face's), so it stays
 * soft on a light roof and on a darker facade.
 */
export interface EdgeClass {
  readonly color: number;
  readonly strength: number;
  readonly relative?: true;
  /** 0 to 1: how much the line fades where lines crowd together (0.85 for a relative one). */
  readonly fade?: number;
}

/** The lines of a style, by what the edge pass finds at the pixel. */
export interface EdgeLook {
  /** Where the building ends against the background or the terrain. */
  readonly contour: EdgeClass;
  /** One volume in front of another. */
  readonly jump: EdgeClass;
  /** A corner of the shape, or a change of material. */
  readonly crease: EdgeClass;
  /** Jumps drawn on both of their sides (the styles of M5C.4), or only on the nearer one. */
  readonly wide?: true;
  /** 0 to 1: how much the inside of recesses and corners darkens. */
  readonly occlusion?: number;
  /** Plants and people get a line around them too. */
  readonly figures?: true;
  /** 0 to 1: the grain of the paper, fixed on the screen (Brutalista). */
  readonly grain?: number;
}

/** One flat tone per direction of face (M10.19): no light is computed, only the shadow. */
export interface FaceTones {
  readonly top: number;
  /** Upright faces turned to the light, and away from it. */
  readonly lit: number;
  readonly shade: number;
  /** Faces turned down (ceilings). */
  readonly under: number;
  /** What the sun does not reach. */
  readonly shadow: number;
}

/** The flat drawings of plants and people (M10.26, M10.27). */
export interface FigureLook {
  /** Each family's four tones, from the darkest to the lightest. */
  readonly plants: Readonly<Record<PlantFamily, readonly [number, number, number, number]>>;
  readonly person: number;
}

export interface ToneLook {
  readonly faces: Readonly<Record<SolidMaterial, FaceTones>>;
  /** Joints drawn on the floors, in millimetres. */
  readonly joints?: { readonly color: number; readonly size: number };
  /** The foot of the model in a colour of its own, up to this height (Branco). */
  readonly base?: { readonly color: number; readonly height: number };
  /** Tones made of lines instead of greys (Brutalista). */
  readonly hatch?: { readonly ink: number };
  /** The terrain in patches of two tones over its own (Jardim). */
  readonly patches?: readonly [number, number];
  readonly figures: FigureLook;
}

export interface StyleLook {
  readonly palette: Palette;
  /** The library finish colours replace the palette's. */
  readonly finishes: boolean;
  /** lambert: matte; standard: physical (PBR). Both take one tone per face. */
  readonly surface: "lambert" | "standard";
  /** The faces take these flat tones instead of the surface's light. */
  readonly tones?: ToneLook;
  /** Top and bottom of the background (a gradient when they differ). */
  readonly background: readonly [number, number];
  /** Edges drawn by the edge pass; undefined draws none. */
  readonly edges: EdgeLook | undefined;
  /** The colour of what the cut plane cuts; the default's dark grey when absent. */
  readonly cap?: number;
  readonly light: LightLook;
}
