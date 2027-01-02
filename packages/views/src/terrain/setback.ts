/** An outline moved inwards or outwards, whichever way it was drawn. */
import type { Vec2 } from "@grafita/core";
import { offsetPolyline, signedArea } from "@grafita/geometry";

/** The setback line, `distance` inside the boundary (outside when negative). */
export const setbackRing = (boundary: readonly Vec2[], distance: number): readonly Vec2[] =>
  offsetPolyline(boundary, true, distance * Math.sign(signedArea(boundary)));
