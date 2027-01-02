/** One derived solid (M2.7): what every representation gives and every 3D style draws. */
import type { Element, LevelId, LightSwitch, Vec2, Water } from "@grafita/core";
import type { Mesh } from "@grafita/geometry";
import type { SurfaceFinish } from "../bim/finish-materials.ts";

/** What a surface looks like in the 3D styles; colours belong to the renderer. */
export type SolidMaterial =
  | "wall"
  | "slab"
  | "floor"
  | "ceiling"
  | "glass"
  | "frame"
  | "furniture"
  | "structure"
  | "terrain"
  | "vegetation"
  | "water";

/** The water of a pool (M11.12): its look, how deep it is and what the pool opens. */
export interface SolidWater extends Water {
  readonly depth: number;
  /** The pool's outer edge in plan: the ground around the model stops there. */
  readonly opening: readonly Vec2[];
}

export interface Solid {
  readonly source: Element["id"];
  readonly mesh: Mesh;
  readonly material: SolidMaterial;
  /** A library finish's colour (sRGB, 0 to 1), over the material's in the shaded style. */
  readonly color?: readonly [number, number, number];
  /** A library finish's pattern, sheen and relief, for the realistic material (M7.7). */
  readonly finish?: SurfaceFinish;
  /** A skin a click passes through to what it covers (a room's wall paint covers the wall). */
  readonly pickThrough?: true;
  /** A finish a few millimetres thick over another solid: it shows its colour, but its edges
   * are the covered solid's (its own thin sides would draw broken lines, M5C.4). */
  readonly skin?: true;
  /** The wall a room's paint lies on: hidden with it (M11.4). */
  readonly covers?: Element["id"];
  /**
   * A stand-in volume (M8): a library model's footprint raised to its height. The working views
   * draw it and clicks, sections and the walk collide with it; the realistic views hide it and
   * draw the model itself.
   */
  readonly proxy?: true;
  /** The level this copy stands on: a pavimento tipo draws one element on many (M10.10). */
  readonly level?: LevelId;
  /** Outside the block being edited: drawn faint, and not hit by clicks (M10.10). */
  readonly faded?: true;
  /** While hidden elements are being shown (M11.5): what the view shows, drawn half through. */
  readonly veiled?: true;
  /** And what it hides, drawn in the accent colour. */
  readonly revealed?: true;
  /** A lamp (M11.6), and when it is on: the realistic views make it glow. */
  readonly lamp?: LightSwitch;
  /** A flat face of water, which the realistic views ripple. */
  readonly water?: SolidWater;
  /** An imported mesh, whose small facets stand for curves: the realistic views round them. */
  readonly smooth?: true;
  /** The face a cut plane opens, black in every style (M11.1). */
  readonly cutFace?: true;
}
