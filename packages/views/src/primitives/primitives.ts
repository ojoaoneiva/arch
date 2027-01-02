/**
 * Drawing primitives (doc 05): the renderer-independent result of deriving a view. Screen,
 * PDF and DXF all consume this list, so changing the 2D renderer never touches the views.
 */
import type { ElementId, Vec2 } from "@grafita/core";

/**
 * `preview` and `guide` are interface-only (tool previews, temporary dimensions); `frame` is
 * the outline of a base image, drawn to pick and snap it but left out of DXF and PDF. `axis` is
 * never drawn: a wall's centre line, there only to be picked and snapped to. `demolished` marks
 * what a renovation removes (M2.9). M3: `beyond` is what a section or elevation sees past its
 * line (thin); `note` is red annotation (tags, callouts, 220 V); `electrical` is blue (127 V,
 * lighting).
 */
export type LineStyle =
  | "detail"
  | "dimension"
  | "hatch"
  | "frame"
  | "preview"
  | "guide"
  | "axis"
  | "demolished"
  | "beyond"
  | "note"
  | "electrical"
  // M5B.8, the pens of the design's drawing standard: doors and windows #7c7c7c, furniture and
  // fixtures #9a9a9a, floor patterns #e4e4e4.
  | "opening"
  | "object"
  | "floor"
  // M10.24, the pens of the drawing styles: the contour of everything that is cut, joined; the
  // ground line; a door's swing; what a section sees far behind; the levels below a plan; the
  // drawn figures of plants and people. A style that does not name one draws it as a plain line.
  | "outline"
  // A cut piece's own lines under that contour: never drawn, still picked and highlighted.
  | "covered"
  | "ground"
  | "swing"
  | "distant"
  | "below"
  | "plant"
  | "person";

export interface LinePrimitive {
  readonly kind: "line";
  /** The model element this primitive was derived from (for picking and highlighting). */
  readonly source: ElementId;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly style: LineStyle;
}

/** Counter-clockwise from `startAngle` through `sweep` radians; a circle has sweep 2π. */
export interface ArcPrimitive {
  readonly kind: "arc";
  readonly source: ElementId;
  readonly center: Vec2;
  readonly radius: number;
  readonly startAngle: number;
  readonly sweep: number;
  readonly style: LineStyle;
}

export type TextAlign = "left" | "center" | "right";

/** Text in model units: `height` is the cap height in mm on the plan. */
export interface TextPrimitive {
  readonly kind: "text";
  readonly source: ElementId;
  readonly position: Vec2;
  readonly text: string;
  readonly height: number;
  readonly rotation: number;
  readonly align: TextAlign;
  readonly style: LineStyle;
  /** Room names and titles are bold (M5B.8). */
  readonly bold?: true;
}

/**
 * Fill tones of the plan (M2): what is cut by the plan's cutting plane is dark ("cut"); light
 * tones mark finishes, rooms and objects seen from above. Renderers choose the colours.
 * M3: `paper` masks what lies under a tag or symbol; `electrical` and `note` fill symbols in
 * blue and red; `ceiling` marks a lowered ceiling (sanca, rebaixo).
 */
export type FillTone =
  | "cut"
  | "cut-light"
  | "room"
  | "surface"
  | "object"
  | "paper"
  | "electrical"
  | "note"
  | "ceiling"
  // M5C.13, the faces of an elevation: walls, glass and frames.
  | "facade"
  | "glass"
  | "frame"
  // M10.24: solid marks of the annotation (scale bar, level symbols); the ground a section cuts;
  // fixtures and worktops, lighter than furniture in some styles; what is built over the
  // terrain; the levels below; the illustrated figures.
  | "ink"
  | "ground"
  | "fixture"
  | "built"
  | "below"
  | "plant"
  | "person"
  // M11.12: the water of a pool.
  | "water";

/** The tone of one patch of an illustrated plant (M10.26): the style gives it a colour. */
export interface PlantShade {
  readonly family: PlantFamily;
  /** 0 the darkest to 3 the lightest. */
  readonly step: 0 | 1 | 2 | 3;
}
export const PLANT_FAMILIES = ["cool", "olive", "bark", "flower"] as const;
export type PlantFamily = (typeof PLANT_FAMILIES)[number];

/** A filled area with no stroke: outlines are drawn as separate lines. */
export interface FillPrimitive {
  readonly kind: "fill";
  readonly source: ElementId;
  readonly ring: readonly Vec2[];
  /** Openings of the area (the rooms inside a union of walls). */
  readonly holes?: readonly (readonly Vec2[])[] | undefined;
  readonly tone: FillTone;
  readonly style: LineStyle;
  readonly shade?: PlantShade | undefined;
}

export type DrawingPrimitive = LinePrimitive | ArcPrimitive | TextPrimitive | FillPrimitive;
