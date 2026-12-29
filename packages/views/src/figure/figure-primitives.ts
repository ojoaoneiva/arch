/** An illustrated figure as fills and thin lines, wherever a view puts its points. */
import type { ElementId, Vec2 } from "@grafita/core";
import type { Ring } from "@grafita/geometry";
import type { DrawingPrimitive, FillPrimitive } from "../primitives/primitives.ts";
import type { Figure, FigurePatch } from "./figure.ts";

export interface FigurePlace {
  readonly source: ElementId;
  readonly at: (p: Vec2) => Vec2;
  /** Drawn with lines over pale tones, instead of patches alone. */
  readonly lined: boolean;
}

/** One patch of a figure on the drawing, its outline first. */
export interface PlacedShape {
  readonly patch: FigurePatch;
  readonly rings: readonly Ring[];
}

export const placedShapes = (figure: Figure, at: FigurePlace["at"]): PlacedShape[] =>
  figure.flatMap((patch) =>
    patch.shapes.map((rings) => ({ patch, rings: rings.map((ring) => ring.map(at)) })),
  );

export const shapeFill = (source: ElementId, { patch, rings }: PlacedShape): FillPrimitive => {
  const [ring = [], ...holes] = rings;
  const { family, step } = patch;
  return {
    kind: "fill",
    source,
    ring,
    ...(holes.length === 0 ? {} : { holes }),
    style: "detail",
    ...(family === "person" ? { tone: "person" } : { tone: "plant", shade: { family, step } }),
  };
};

/** The trunk, the silhouette and the inner leaves draw a plant: not every band is lined. */
const isLined = ({ family, step }: FigurePatch, lined: boolean): boolean =>
  family === "person" || (lined && (family === "bark" || step === 0 || step === 2));

/** The outlines a figure draws, as pairs of points. */
export const shapeLines = (
  { patch, rings }: PlacedShape,
  lined: boolean,
): (readonly [Vec2, Vec2])[] =>
  isLined(patch, lined)
    ? rings.flatMap((ring) => ring.map((a, i) => [a, ring[(i + 1) % ring.length] ?? a] as const))
    : [];

export const penOfPatch = ({ family }: FigurePatch): "plant" | "person" =>
  family === "person" ? "person" : "plant";

export const figurePrimitives = (
  figure: Figure,
  { source, at, lined }: FigurePlace,
): DrawingPrimitive[] => {
  const shapes = placedShapes(figure, at);
  return [
    ...shapes.map((shape) => shapeFill(source, shape)),
    ...shapes.flatMap((shape) =>
      shapeLines(shape, lined).map(([a, b]): DrawingPrimitive => ({
        kind: "line",
        source,
        a,
        b,
        style: penOfPatch(shape.patch),
      })),
    ),
  ];
};
