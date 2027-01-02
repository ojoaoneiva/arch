/**
 * Fills as triangle vertex arrays for the GPU, relative to `origin` like the lines (see
 * line-buffers.ts for why). Fills sit under the lines; a selected fill takes a tint of the
 * selection colour.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import {
  fillTriangles,
  mix,
  type DrawingPrimitive,
  type FillPrimitive,
  type FillTone,
} from "@grafita/views";
import { fillColor, inkOf, type Inks } from "../theme/drawing-style.ts";
import type { LineBuffers } from "./line-buffers.ts";

export interface FillInput {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly origin: Vec2;
  readonly inks: Inks;
}

/** Drawing order: rooms and floors first, then objects, then the cut on top. */
const ORDER: Readonly<Record<FillTone, number>> = {
  below: -1,
  built: 0,
  room: 0,
  surface: 1,
  water: 2,
  // An elevation's faces share one rank: their own order, far to near, is kept.
  facade: 1,
  glass: 1,
  frame: 1,
  ceiling: 2,
  object: 3,
  fixture: 3,
  "cut-light": 4,
  ground: 4,
  cut: 5,
  // Trees and people stand in front of what the drawing cuts.
  plant: 6,
  person: 6,
  paper: 6,
  electrical: 7,
  note: 7,
  ink: 7,
};

const GROUND_FILLS: ReadonlySet<FillTone> = new Set(["below", "built", "room"]);

/** The levels below, the rooms' fill and the floor pattern: drawn under every other fill. */
export const isGround = (p: DrawingPrimitive): boolean =>
  p.kind === "fill" ? GROUND_FILLS.has(p.tone) : p.style === "floor" || p.style === "below";

/** The fills in the order they are painted, the lines and texts after them as they came. */
export const paintOrder = (primitives: readonly DrawingPrimitive[]): DrawingPrimitive[] => {
  const fills = primitives.filter((p): p is FillPrimitive => p.kind === "fill");
  fills.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
  return [...fills, ...primitives.filter((p) => p.kind !== "fill")];
};

/** A selected room covers a lot of paper: it takes a lighter tint than a wall (M10.4). */
const FLOORS: ReadonlySet<FillTone> = new Set(["room", "surface", "built"]);

export const toFillBuffers = (input: FillInput): LineBuffers => {
  const positions: number[] = [];
  const colors: number[] = [];
  const fills = input.primitives.filter((p): p is FillPrimitive => p.kind === "fill");
  fills.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
  for (const primitive of fills) {
    const { style } = inkOf(input.inks, primitive.source);
    const base = fillColor(style, primitive);
    const color = input.selected.has(primitive.source)
      ? mix(base, style.lines.selected, FLOORS.has(primitive.tone) ? 0.12 : 0.35)
      : base;
    for (const p of fillTriangles(primitive)) {
      positions.push(p.x - input.origin.x, p.y - input.origin.y, -1);
      colors.push(...color);
    }
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
};
