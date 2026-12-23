/**
 * What Selecionar shows under the cursor (M5B): the element it would pick, outlined in the hover
 * colour, and the cursor of the canvas (an arrow, a hand over something pickable, a cross for
 * tools that draw). Pure, so it is tested without the canvas.
 */
import type { ElementId } from "@grafita/core";
import { HOVER_SOURCE } from "@grafita/render2d";
import type { DrawingPrimitive } from "@grafita/views";

export type CanvasCursor = "default" | "pointer" | "crosshair";

/** Selecionar and the modify tools pick what is there; the others draw. */
const PICKING_TOOLS: ReadonlySet<string> = new Set(["select"]);

export const canvasCursor = (
  toolId: string | undefined,
  hover: ElementId | undefined,
): CanvasCursor => {
  if (toolId !== undefined && !PICKING_TOOLS.has(toolId)) return "crosshair";
  return hover === undefined ? "default" : "pointer";
};

let last:
  | {
      readonly primitives: readonly DrawingPrimitive[];
      readonly hover: ElementId;
      readonly outline: readonly DrawingPrimitive[];
    }
  | undefined;

/** The hovered element's lines as preview, so only the small preview layer is redrawn. */
export const hoverOutline = (
  primitives: readonly DrawingPrimitive[],
  hover: ElementId | undefined,
): readonly DrawingPrimitive[] => {
  if (hover === undefined) return [];
  if (last?.primitives === primitives && last.hover === hover) return last.outline;
  const outline = primitives
    .filter((p) => p.source === hover && p.kind !== "text" && p.kind !== "fill")
    .map((p) => ({ ...p, source: HOVER_SOURCE }));
  last = { primitives, hover, outline };
  return outline;
};
