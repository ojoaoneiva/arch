/**
 * Lines with a width (M10.24). The GPU draws a line one pixel wide at any zoom; a style that
 * names a thickness needs it in proportion to the drawing, as it prints. Each such segment is
 * drawn as a thin rectangle, half the width to each side and as much past both ends, so corners
 * close. The plain line stays on top: zoomed far out it is what still shows.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import { segmentsOf, type DrawingPrimitive, type Segment } from "@grafita/views";
import { inkOf, type Ink, type Inks } from "../theme/drawing-style.ts";
import { styleColor } from "../theme/theme-colors.ts";
import type { LineBuffers, Rgb } from "./line-buffers.ts";

const WHITE: Rgb = [1, 1, 1];
/** On paper: the selected line and the white edge around it. */
const HALO = { edge: 1.1, line: 0.5 } as const;

interface Stroke {
  readonly width: number;
  readonly color: Rgb;
}

/** The two triangles of the stroke along a → b, `half` its half width. */
export const strokeQuad = (a: Vec2, b: Vec2, half: number): readonly Vec2[] => {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return [];
  const [ux, uy] = [((b.x - a.x) / length) * half, ((b.y - a.y) / length) * half];
  const p = { x: a.x - ux - uy, y: a.y - uy + ux };
  const q = { x: b.x + ux - uy, y: b.y + uy + ux };
  const r = { x: b.x + ux + uy, y: b.y + uy - ux };
  const s = { x: a.x - ux + uy, y: a.y - uy - ux };
  return [p, s, r, p, r, q];
};

const strokesOf = ({ style, unit }: Ink, p: DrawingPrimitive, selected: boolean): Stroke[] => {
  if (selected && p.style !== "floor")
    return style.halo === true
      ? [
          { width: HALO.edge * unit, color: WHITE },
          { width: HALO.line * unit, color: style.lines.selected },
        ]
      : [];
  const width = style.widths[p.style];
  return width === undefined
    ? []
    : [{ width: width * unit, color: styleColor(style.lines, p.style) }];
};

export interface StrokeInput {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly origin: Vec2;
  readonly inks: Inks;
}

export const toStrokeBuffers = (input: StrokeInput): LineBuffers => {
  const positions: number[] = [];
  const colors: number[] = [];
  const push = ([a, b]: Segment, { width, color }: Stroke): void => {
    for (const q of strokeQuad(a, b, width / 2)) {
      positions.push(q.x - input.origin.x, q.y - input.origin.y, 0);
      colors.push(...color);
    }
  };
  for (const p of input.primitives) {
    if (p.kind === "fill" || p.kind === "text") continue;
    const segments = segmentsOf(p);
    for (const stroke of strokesOf(inkOf(input.inks, p.source), p, input.selected.has(p.source)))
      for (const segment of segments) push(segment, stroke);
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
};
