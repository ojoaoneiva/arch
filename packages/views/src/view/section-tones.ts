/**
 * What the 3D engine must photograph to put tones under a Brutalista section or elevation
 * (M10.23, ADR-073): the solids, the eye and the window. Still a derived description (rule 3):
 * no renderer is known here.
 */
import type { Vec2, ViewLine } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { boundsOf, type Rect } from "../sheet/paper.ts";
import type { Solid } from "../solids/solids.ts";
import type { Segment } from "./section-cut.ts";
import type { Perspective } from "./section-perspective.ts";

export interface ToneView {
  readonly solids: readonly Solid[];
  readonly line: ViewLine;
  /** Undefined for parallel rays. */
  readonly perspective: Perspective | undefined;
  /** How far behind the plane the view sees; may be Infinity. */
  readonly depth: number;
  /** The window, in the drawing's (s, z) millimetres. */
  readonly rect: Rect;
  /** Earth cut by the plane: nothing shows there. */
  readonly earth: readonly (readonly Vec2[])[];
}

const earthUnder = (terrain: readonly Segment[], bottom: number): Vec2[][] =>
  terrain.map(([a, b]) => [a, b, { x: b.x, y: bottom }, { x: a.x, y: bottom }]);

export interface ToneInput extends Omit<ToneView, "rect" | "earth"> {
  readonly primitives: readonly DrawingPrimitive[];
  readonly terrain: readonly Segment[];
}

export const toneViewOf = ({ primitives, terrain, ...eye }: ToneInput): ToneView | undefined => {
  const rect = boundsOf(primitives);
  if (rect === undefined || rect.w <= 0 || rect.h <= 0) return undefined;
  return { ...eye, rect, earth: earthUnder(terrain, rect.y - rect.h) };
};
