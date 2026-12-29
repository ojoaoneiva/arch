/**
 * The Tool contract (doc 03): a tool turns pointer input into commands and a preview.
 * Tools never touch the model (rule 2): they read it and hold only their in-progress interaction.
 */
import type { Command, ElementId, LevelId, Model, Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LinePrimitive, PlanRegistry } from "@grafita/views";
import type { BimDefaults } from "./bim/bim-defaults.ts";

export interface ToolContext {
  readonly levelId: LevelId;
  /** Read-only: tools that need element data (offset, trim) look here, never write. */
  readonly model: Model;
  /** Element kinds as curves (trim, extend, offset). */
  readonly plans: PlanRegistry;
  readonly primitives: readonly DrawingPrimitive[];
  readonly selection: ReadonlySet<ElementId>;
  /** How far from a line a click still picks it, in mm at the current zoom. */
  readonly toleranceMm: number;
  /** Shift held: the click adds to or removes from the selection. */
  readonly additive: boolean;
  /** What new building elements start with (wall type, height, furniture family). */
  readonly defaults: BimDefaults;
  /** What a 3D click met (M10.7); absent on the plan, where the nearest line is picked. */
  readonly under?: { readonly id: ElementId | undefined } | undefined;
  /** Text of the reference dimensions a tool shows, in the interface's units (M5B.13). */
  readonly formatLength: (mm: number) => string;
}

/** What one input produced: the next hint, a preview and, optionally, a command or selection. */
export interface ToolStep {
  readonly hintKey: string;
  readonly preview: readonly DrawingPrimitive[];
  readonly command?: Command;
  readonly selection?: ReadonlySet<ElementId>;
  /**
   * The last fixed point, if the next point is measured from it: ortho, axis guides and typed
   * lengths ("1200", "1200<90", "300,400") work relative to it.
   */
  readonly anchor?: Vec2 | undefined;
  /** The tool waits for a line of text (the text tool): the interface shows a text field. */
  readonly textEntry?: boolean;
  /** What the text field starts with (a room's current name, M5B.9). */
  readonly textValue?: string;
  /** What the next click would run, for the 3D view's preview (M10.8); built only if asked. */
  readonly ghost?: (() => Command | undefined) | undefined;
  /** Selecionar: the element a click would pick, outlined under the cursor (M5B). */
  readonly hover?: ElementId | undefined;
}

export interface Tool {
  readonly start: (context: ToolContext) => ToolStep;
  readonly pointerDown: (context: ToolContext, point: Vec2) => ToolStep;
  readonly pointerMove: (context: ToolContext, point: Vec2) => ToolStep;
  /** The button released; a step when it ends a drag begun on the press, else undefined. */
  readonly pointerUp?: (context: ToolContext, point: Vec2) => ToolStep | undefined;
  /** Enter, or leaving the tool: commits what is in progress (an open polyline). */
  readonly finish?: (context: ToolContext) => ToolStep;
  /** A typed value the tool reads itself (sides, count, distance); undefined = not its kind. */
  readonly typed?: (context: ToolContext, value: number) => ToolStep | undefined;
  /** The text typed in the field opened by `textEntry`. */
  readonly text?: (context: ToolContext, value: string) => ToolStep;
  /** Space: turns what the tool is about to place (an opening's side, M5B.12). */
  readonly flip?: (context: ToolContext) => ToolStep | undefined;
  /**
   * The tool stays on after a finished edit (trim, extend: one pick after another). Others hand
   * back to Selecionar once what they insert is in (M5B): a step with a command and no anchor.
   */
  readonly repeats?: true;
  /**
   * Whether the next point goes through the snap engine; always when absent. Selecionar snaps
   * only while it holds something: idle, it neither draws guides nor moves the click (M10.1).
   */
  readonly snaps?: () => boolean;
}

export type ToolFactory = () => Tool;

/** Preview primitives belong to no element. */
export const PREVIEW_SOURCE = "preview" as ElementId;

export const previewLine = (a: Vec2, b: Vec2): LinePrimitive => ({
  kind: "line",
  source: PREVIEW_SOURCE,
  a,
  b,
  style: "detail",
});

/** Lines through consecutive points (closing back to the first when `closed`). */
export const previewPath = (points: readonly Vec2[], closed = false): LinePrimitive[] => {
  const lines = points.slice(1).map((p, i) => previewLine(points[i] as Vec2, p));
  const first = points[0];
  const last = points.at(-1);
  if (closed && first !== undefined && last !== undefined && points.length > 2) {
    lines.push(previewLine(last, first));
  }
  return lines;
};

/** Shared empty preview: keeping its identity lets the renderer skip re-uploading. */
export const NO_PREVIEW: readonly DrawingPrimitive[] = Object.freeze([]);

export const hintOnly = (hintKey: string): ToolStep => ({ hintKey, preview: NO_PREVIEW });
