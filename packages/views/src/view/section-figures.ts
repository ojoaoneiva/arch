/**
 * Plants and people in the sections and elevations of the illustrated styles (M10.26, M10.27):
 * each figure stands at its place, turned to the viewer, shrunk by the perspective where there
 * is one, and cut where the building stands in front of it. The lines behind it are hidden by
 * its silhouette, as by any other solid.
 */
import { vec2, withHosted, type Model, type Vec2, type View } from "@grafita/core";
import { intersectPolygons, triangulate, type Ring } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { cardDrawing, figureCards, type FigureCard } from "../figure/figure-cards.ts";
import type { Figure } from "../figure/figure.ts";
import {
  penOfPatch,
  placedShapes,
  shapeFill,
  shapeLines,
  type PlacedShape,
} from "../figure/figure-primitives.ts";
import { boxOf, visibleRegion } from "../figure/visible-region.ts";
import type { StyleTraits } from "../style/style-traits.ts";
import { hiddenCategories } from "./categories.ts";
import type { Tri } from "./occluder-grid.ts";
import type { Scope } from "./section-collect.ts";
import type { Point3 } from "./section-frame.ts";
import { visibleParts, type Occluders } from "./section-hidden.ts";

export interface SeenFigure {
  readonly card: FigureCard;
  readonly shapes: readonly PlacedShape[];
  /** Depth on the drawing, after the perspective. */
  readonly depth: number;
}

/** 1 or −1: a person walks the way it faces; neighbours of one species turn by their seed. */
const turnOf = ({ base, rotation, mirrored, seed, figure }: FigureCard, scope: Scope): number => {
  const { project } = scope.frame;
  const ahead = project(base.x + Math.cos(rotation), base.y + Math.sin(rotation), 0);
  const back = figure.kind === "person" ? ahead.s < project(base.x, base.y, 0).s : seed % 2 === 1;
  return back === mirrored ? 1 : -1;
};

const placed = (card: FigureCard, figure: Figure, scope: Scope): SeenFigure | undefined => {
  const base = scope.frame.project(card.base.x, card.base.y, card.base.z);
  if (base.t < 0 || base.t > scope.depth) return undefined;
  const side = turnOf(card, scope) * card.scale;
  const point = (p: Vec2): Point3 => {
    const at = { s: base.s + p.x * side, z: base.z + p.y * card.scale, t: base.t };
    return scope.warp === undefined ? at : scope.warp(at);
  };
  const at = (p: Vec2): Vec2 => {
    const { s, z } = point(p);
    return vec2(s, z);
  };
  return { card, shapes: placedShapes(figure, at), depth: point(vec2(0, 0)).t };
};

/** The figures the view sees, the farthest first. */
export const seenFigures = (
  model: Model,
  view: View,
  { traits, scope }: { readonly traits: StyleTraits; readonly scope: Scope },
): readonly SeenFigure[] => {
  const people = !hiddenCategories(view).has("people");
  if (traits.plants === "symbol" && !people) return [];
  const phases = view.phases === undefined ? undefined : new Set(view.phases);
  const hidden = withHosted(model, view.concealed);
  return figureCards(model, { phases, people, hidden, view: view.id })
    .filter((card) => card.figure.kind === "person" || traits.plants !== "symbol")
    .flatMap((card) => {
      const figure = cardDrawing(card.figure, "side");
      const seen = figure === undefined ? undefined : placed(card, figure, scope);
      return seen === undefined ? [] : [seen];
    })
    .sort((a, b) => b.depth - a.depth);
};

/** What the figures hide: their silhouettes, at their depth. */
export const figureCover = (figures: readonly SeenFigure[]): Tri[] =>
  figures.flatMap(({ shapes, depth }) =>
    shapes
      .filter(({ patch }) => patch.step === 0 || patch.family === "bark")
      .flatMap(({ rings: [ring = [], ...holes] }) => {
        const points = [ring, ...holes].flat();
        const corners = triangulate(ring, holes).map((i): Point3 => {
          const p = points[i] ?? vec2(0, 0);
          return { s: p.x, z: p.y, t: depth };
        });
        return Array.from(
          { length: corners.length / 3 },
          (_, i) => corners.slice(3 * i, 3 * i + 3) as unknown as Tri,
        );
      }),
  );

const cutTo = (shape: PlacedShape, region: readonly (readonly Ring[])[]): PlacedShape[] => {
  try {
    return intersectPolygons(shape.rings, region).map((rings) => ({ ...shape, rings }));
  } catch {
    // A polygon the clipper cannot solve is drawn whole: a plant a little over a wall.
    return [shape];
  }
};

const seenShapes = ({ shapes, depth }: SeenFigure, building: Occluders): readonly PlacedShape[] => {
  const box = boxOf(shapes.map((s) => s.rings[0] ?? []));
  const seen = (p: Vec2): boolean => !building.hidden({ s: p.x, z: p.y, t: depth });
  const region = visibleRegion(seen, box);
  if (region === "all") return shapes;
  return region === "none" ? [] : shapes.flatMap((shape) => cutTo(shape, region));
};

/** `building` hides the fills; `all`, with the figures in it, the lines too. */
export const figureDrawing = (
  figures: readonly SeenFigure[],
  traits: StyleTraits,
  { building, all }: { readonly building: Occluders; readonly all: Occluders },
): DrawingPrimitive[] =>
  figures.flatMap((figure) => {
    const { source } = figure.card;
    const fills = seenShapes(figure, building).map((shape) => shapeFill(source, shape));
    if (fills.length === 0) return [];
    const at = (p: Vec2): Point3 => ({ s: p.x, z: p.y, t: figure.depth });
    const lines = figure.shapes.flatMap((shape) =>
      shapeLines(shape, traits.plants === "lines")
        .flatMap(([a, b]) => visibleParts(at(a), at(b), all))
        .map(([a, b]): DrawingPrimitive => ({
          kind: "line",
          source,
          a,
          b,
          style: penOfPatch(shape.patch),
        })),
    );
    return [...fills, ...lines];
  });
