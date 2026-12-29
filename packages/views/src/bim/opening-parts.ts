/**
 * Parts of doors and windows in plan with their real thickness (M5B.8, design board "Planta
 * baixa · padrão de desenho"): a window's gap reads white, a door's like the floor, the jambs are white rectangles across
 * the wall, a door leaf is a thin rectangle, a window has its frame, the glass as two close
 * lines and a mullion between leaves. All in the wall's frame: `along` from the wall's start,
 * `offset` to its left.
 */
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { wallPoint, type WallInfo } from "./wall-model.ts";

/** Door jamb (batente) and window frame widths along the wall, and the leaf thickness. */
export const DOOR_JAMB = 40;
export const WINDOW_JAMB = 50;
export const LEAF = 35;
/** The window frame's depth across the wall and the gap between the two glass lines. */
export const WINDOW_DEPTH = 60;
export const GLASS_GAP = 12;

export interface Span {
  readonly info: WallInfo;
  readonly source: ElementId;
  readonly from: number;
  readonly to: number;
}

const ring = (s: Span, [a, b]: readonly [number, number], [o1, o2]: readonly [number, number]) => [
  wallPoint(s.info, a, o1),
  wallPoint(s.info, b, o1),
  wallPoint(s.info, b, o2),
  wallPoint(s.info, a, o2),
];

/** A white rectangle with its outline. */
export const box = (
  s: Span,
  along: readonly [number, number],
  offsets: readonly [number, number],
): DrawingPrimitive[] => {
  const corners = ring(s, along, offsets);
  return [
    { kind: "fill", source: s.source, ring: corners, tone: "paper", style: "detail" },
    ...corners.map((a, i): DrawingPrimitive => ({
      kind: "line",
      source: s.source,
      a,
      b: corners[(i + 1) % corners.length] ?? a,
      style: "opening",
    })),
  ];
};

/** The gap through the wall: white in a window, the floor's tone in a door (M10.2). */
export const gapFill = (s: Span, tone: "paper" | "room"): DrawingPrimitive => ({
  kind: "fill",
  source: s.source,
  ring: ring(s, [s.from, s.to], [s.info.left, -s.info.right]),
  tone,
  style: "detail",
});

/** A jamb at each side of the gap, `width` along the wall, `[o1, o2]` across it. */
export const jambs = (
  s: Span,
  width: number,
  offsets: readonly [number, number] = [s.info.left, -s.info.right],
): DrawingPrimitive[] => [
  ...box(s, [s.from, s.from + width], offsets),
  ...box(s, [s.to - width, s.to], offsets),
];

/** The window's middle line across the wall. */
export const middleOf = (info: WallInfo): number => (info.left - info.right) / 2;

/** A mullion across the frame depth at `at` along the wall. */
export const mullion = (s: Span, at: number): DrawingPrimitive[] => {
  const mid = middleOf(s.info);
  return box(
    s,
    [at - WINDOW_JAMB / 2, at + WINDOW_JAMB / 2],
    [mid - WINDOW_DEPTH / 2, mid + WINDOW_DEPTH / 2],
  );
};

/** Glass between the frames as two close lines, and a mullion at each of `cuts`. */
export const glazing = (s: Span, cuts: readonly number[]): DrawingPrimitive[] => {
  const mid = middleOf(s.info);
  const [from, to] = [s.from + WINDOW_JAMB, s.to - WINDOW_JAMB];
  const glass = [mid - GLASS_GAP / 2, mid + GLASS_GAP / 2].map((offset): DrawingPrimitive => ({
    kind: "line",
    source: s.source,
    a: wallPoint(s.info, from, offset),
    b: wallPoint(s.info, to, offset),
    style: "opening",
  }));
  return [...glass, ...cuts.flatMap((at) => mullion(s, at))];
};
