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
import type { LineBuffers, Rgb } from "./line-buffers.ts";

export type FillTheme = Readonly<Record<FillTone, Rgb>>;

export const DEFAULT_FILL_THEME: FillTheme = {
  // The drawing standard of the design (board "Planta baixa · padrão de desenho"): walls #494949,
  // rooms #f7f7f7, furniture white (M5B.8).
  cut: [0.286, 0.286, 0.286],
  "cut-light": [0.72, 0.74, 0.73],
  room: [0.969, 0.969, 0.969],
  surface: [0.93, 0.94, 0.93],
  object: [1, 1, 1],
  paper: [1, 1, 1],
  electrical: [0.11, 0.31, 0.72],
  note: [0.75, 0.15, 0.11],
  ceiling: [0.98, 0.95, 0.78],
  // "Fachadas · referência principal" (M5C.13): white walls, glass #ebeff0, grey frames.
  facade: [1, 1, 1],
  glass: [0.922, 0.937, 0.941],
  frame: [0.55, 0.56, 0.56],
  // The marks and grounds that were drawn as cut until the styles told them apart (M10.24).
  ink: [0.286, 0.286, 0.286],
  ground: [0.286, 0.286, 0.286],
  fixture: [1, 1, 1],
  built: [0.969, 0.969, 0.969],
  below: [0.969, 0.969, 0.969],
  plant: [0.93, 0.94, 0.93],
  person: [1, 1, 1],
};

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
