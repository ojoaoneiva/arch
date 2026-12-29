/**
 * The kind of pen each line style prints with (M5C.15, ADR-058): what the plan cuts is the
 * thickest, what is seen or beyond comes next, then frames and objects, then annotation.
 */
import type { PenCategory } from "@grafita/interop";
import type { DrawingPrimitive, LineStyle } from "@grafita/views";

const CATEGORY: Readonly<Record<LineStyle, PenCategory>> = {
  detail: "cut",
  frame: "object",
  beyond: "view",
  guide: "view",
  axis: "fine",
  opening: "object",
  object: "object",
  demolished: "object",
  floor: "fine",
  hatch: "fine",
  dimension: "fine",
  note: "fine",
  electrical: "fine",
  preview: "fine",
  outline: "cut",
  covered: "fine",
  ground: "cut",
  swing: "fine",
  distant: "fine",
  below: "fine",
  plant: "fine",
  person: "fine",
};

/** A line's pen kind; texts and fills have none (their size is their own). */
export const penCategory = (p: DrawingPrimitive): PenCategory | undefined =>
  p.kind === "text" || p.kind === "fill" ? undefined : CATEGORY[p.style];
