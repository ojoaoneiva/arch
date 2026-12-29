/**
 * Everything a drawing cuts as one shape (M10.24, M10.30). With a dark cut, neighbouring walls
 * melt into each other by themselves; with a white one each wall would show its own line where
 * it meets the next. So the cut areas are united and only the border of the union is drawn.
 *
 * Each piece keeps its own fill over the union's, to be picked and tinted, and its own lines
 * become `covered`: never drawn, still picked, snapped to and highlighted.
 */
import type { ElementId } from "@grafita/core";
import { joinRings, type Ring } from "@grafita/geometry";
import type { DrawingPrimitive, FillTone, LineStyle } from "../primitives/primitives.ts";

export interface CutPiece {
  readonly source: ElementId;
  readonly ring: Ring;
}

interface Join {
  /** What the union belongs to: the view, so no element is picked through it. */
  readonly owner: ElementId;
  readonly tone: FillTone;
  readonly contour: LineStyle;
}

const contourOf = (owner: ElementId, ring: Ring, style: LineStyle): DrawingPrimitive[] =>
  ring.map((a, i) => ({
    kind: "line",
    source: owner,
    a,
    b: ring[(i + 1) % ring.length] ?? a,
    style,
  }));

/** The union under the pieces, the pieces, and the contour of the union. */
export const joinedCut = (pieces: readonly CutPiece[], join: Join): DrawingPrimitive[] => {
  const { owner, tone, contour } = join;
  const union = joinRings(pieces.map((p) => p.ring));
  const fills = union.map(([ring = [], ...holes]): DrawingPrimitive => ({
    kind: "fill",
    source: owner,
    ring,
    ...(holes.length === 0 ? {} : { holes }),
    tone,
    style: "covered",
  }));
  return [
    ...fills,
    ...pieces.map(({ source, ring }): DrawingPrimitive => ({
      kind: "fill",
      source,
      ring,
      tone,
      style: "detail",
    })),
    ...union.flat().flatMap((ring) => contourOf(owner, ring, contour)),
  ];
};

/** The lines of a cut piece, kept only to be picked and snapped to. */
export const covered = (p: DrawingPrimitive): DrawingPrimitive =>
  p.style === "axis" || p.kind === "fill" ? p : { ...p, style: "covered" };
