/**
 * What Selecionar shows under the cursor (M5B): the element it would pick, outlined in the hover
 * colour, and the cursor of the canvas: always the arrow of the Selecionar icon (M5B.7: the hover
 * outline alone says what a click picks), a cross for tools that draw. Pure, so it is tested
 * without the canvas.
 */
import type { ElementId } from "@grafita/core";
import { HOVER_SOURCE, SELECTED_SOURCE } from "@grafita/render2d";
import type { DrawingPrimitive } from "@grafita/views";

export type CanvasCursor = "default" | "crosshair";

/** Selecionar and the modify tools pick what is there; the others draw. */
const PICKING_TOOLS: ReadonlySet<string> = new Set(["select"]);

export const canvasCursor = (toolId: string | undefined): CanvasCursor =>
  toolId !== undefined && !PICKING_TOOLS.has(toolId) ? "crosshair" : "default";

let lastFloors:
  | {
      readonly primitives: readonly DrawingPrimitive[];
      readonly selection: ReadonlySet<ElementId>;
      readonly outline: readonly DrawingPrimitive[];
    }
  | undefined;

/** The outline of each selected room: a room draws no line of its own (M10.4). */
export const roomOutlines = (
  primitives: readonly DrawingPrimitive[],
  selection: ReadonlySet<ElementId>,
): readonly DrawingPrimitive[] => {
  if (selection.size === 0) return [];
  if (lastFloors?.primitives === primitives && lastFloors.selection === selection)
    return lastFloors.outline;
  const outline = primitives.flatMap((p) =>
    p.kind === "fill" && p.tone === "room" && p.style === "detail" && selection.has(p.source)
      ? p.ring.map((a, i): DrawingPrimitive => ({
          kind: "line",
          source: SELECTED_SOURCE,
          a,
          b: p.ring[(i + 1) % p.ring.length] ?? a,
          style: "preview",
        }))
      : [],
  );
  lastFloors = { primitives, selection, outline };
  return outline;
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
