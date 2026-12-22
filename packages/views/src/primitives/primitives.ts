/**
 * Drawing primitives (doc 05): the renderer-independent result of deriving a view. Screen,
 * PDF and DXF all consume this list, so changing the 2D renderer never touches the views.
 */
import type { ElementId, Vec2 } from "@grafita/core";

/**
 * `preview` and `guide` are interface-only (tool previews, temporary dimensions); `frame` is
 * the outline of a base image, drawn to pick and snap it but left out of DXF and PDF.
 */
export type LineStyle = "detail" | "dimension" | "hatch" | "frame" | "preview" | "guide";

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
}

export type DrawingPrimitive = LinePrimitive | ArcPrimitive | TextPrimitive;
