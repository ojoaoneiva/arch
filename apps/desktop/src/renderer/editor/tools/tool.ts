/**
 * The Tool contract (doc 03): a tool turns pointer input into commands and a preview.
 * Tools never touch the model (rule 2); they hold only their in-progress interaction.
 */
import type { Command, ElementId, LevelId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LinePrimitive } from "@grafita/views";

export interface ToolContext {
  readonly levelId: LevelId;
  readonly primitives: readonly DrawingPrimitive[];
  readonly selection: ReadonlySet<ElementId>;
  /** How far from a line a click still picks it, in mm at the current zoom. */
  readonly toleranceMm: number;
}

/** What one input produced: the next hint, a preview and, optionally, a command or selection. */
export interface ToolStep {
  readonly hintKey: string;
  readonly preview: readonly DrawingPrimitive[];
  readonly command?: Command;
  readonly selection?: ReadonlySet<ElementId>;
}

export interface Tool {
  readonly start: (context: ToolContext) => ToolStep;
  readonly pointerDown: (context: ToolContext, point: Vec2) => ToolStep;
  readonly pointerMove: (context: ToolContext, point: Vec2) => ToolStep;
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

/** Shared empty preview: keeping its identity lets the renderer skip re-uploading. */
export const NO_PREVIEW: readonly DrawingPrimitive[] = Object.freeze([]);

export const hintOnly = (hintKey: string): ToolStep => ({ hintKey, preview: NO_PREVIEW });
