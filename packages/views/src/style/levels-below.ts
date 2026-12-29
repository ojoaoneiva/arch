/**
 * The levels below a plan (M10.32, ADR-078): what one would see looking down from the open
 * level. Drawn from the bottom up like stacked sheets: each level paints its built area over
 * the one before, so only what nothing covers is seen. Of a lower level it shows the ground,
 * the plants, the outer floors, the walls and the roof slabs; never its interior, whose area is
 * plain with its contour. Lines are cut where a higher level covers them, because the drawing
 * paints every line over every fill.
 *
 * A pavimento tipo repeats one level many times (ADR-055): its copies cover one another, so the
 * series is drawn once, and not at all under one of its own copies.
 */
import {
  FLOOR,
  LIBRARY_OBJECT,
  ROOM,
  seriesSource,
  SLAB,
  TERRAIN,
  WALL,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type SurfaceProps,
  type View,
} from "@grafita/core";
import {
  hatchSegments,
  joinRings,
  outsideCover,
  unionPolygons,
  type Cover,
  type Ring,
} from "@grafita/geometry";
import { roomRegion } from "../bim/room-region.ts";
import { levelWalls } from "../bim/wall-model.ts";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import { segmentsOf } from "../primitives/tessellate.ts";

/** Boards of a roof seen from above. */
const ROOF_BOARDS = 300;

export interface BelowScope {
  /** Elements the view shows (its hidden categories and phases). */
  readonly include: (element: Element) => boolean;
  /** An element as the view's style draws it in plan. */
  readonly draw: (element: Element) => readonly DrawingPrimitive[];
}

const SURFACES: ReadonlySet<string> = new Set([SLAB, FLOOR]);
/** Drawn by their own plan representation, faded. */
const SEEN: ReadonlySet<string> = new Set([TERRAIN, LIBRARY_OBJECT]);

const ringsOf = (model: Model, element: Element): readonly Ring[] => {
  if (SURFACES.has(element.kind)) return [(element.props as unknown as SurfaceProps).boundary];
  if (element.kind === ROOM) {
    const region = roomRegion(model, element);
    return region === undefined ? [] : [region];
  }
  if (element.kind !== WALL) return [];
  const info = levelWalls(model, element.levelId).get(element.id);
  return info === undefined ? [] : [info.shape.outline];
};

const elementsOf = (model: Model, level: LevelId, scope: BelowScope): Element[] =>
  [...model.elements.values()].filter((e) => e.levelId === level && scope.include(e));

/** What a level covers: its walls, rooms, slabs and floors as one shape. */
const footprint = (model: Model, elements: readonly Element[]): Cover =>
  joinRings(elements.flatMap((e) => ringsOf(model, e)));

/** The levels to draw, the lowest first: each series once, at its highest copy. */
const levelsBelow = (model: Model, open: LevelId): readonly LevelId[] => {
  const height = model.levels.get(open)?.elevation ?? 0;
  const lower = [...model.levels.values()]
    .filter((l) => l.elevation < height)
    .sort((a, b) => a.elevation - b.elevation);
  const top = new Map(lower.map((l) => [seriesSource(model, l.id), l.id]));
  top.delete(seriesSource(model, open));
  return lower
    .filter((l) => top.get(seriesSource(model, l.id)) === l.id)
    .map((l) => seriesSource(model, l.id));
};

interface Seen {
  readonly source: ElementId;
  readonly a: { readonly x: number; readonly y: number };
  readonly b: { readonly x: number; readonly y: number };
  readonly style: LineStyle;
}

const edgesOf = (source: ElementId, rings: readonly Ring[]): Seen[] =>
  rings.flatMap((ring) =>
    ring.map((a, i) => ({ source, a, b: ring[(i + 1) % ring.length] ?? a, style: "below" })),
  );

/** The roof: slabs of the level that nothing of their own level stands on, in light boards. */
const roofBoards = (source: ElementId, elements: readonly Element[]): Seen[] =>
  elements
    .filter((e) => e.kind === SLAB)
    .flatMap((e) =>
      hatchSegments((e.props as unknown as SurfaceProps).boundary, 0, ROOF_BOARDS).map(
        ([a, b]) => ({ source, a, b, style: "floor" }) as const,
      ),
    );

const plantsAndGround = (source: ElementId, elements: readonly Element[], scope: BelowScope) =>
  elements
    .filter((e) => SEEN.has(e.kind))
    .flatMap((e) => scope.draw(e))
    .flatMap((p) => segmentsOf(p).map(([a, b]): Seen => ({ source, a, b, style: "below" })));

export const levelsBelowPlan = (
  model: Model,
  view: View,
  scope: BelowScope,
): readonly DrawingPrimitive[] => {
  const source = view.id as unknown as ElementId;
  const own = seriesSource(model, view.levelId);
  const levels = levelsBelow(model, view.levelId);
  let cover = footprint(model, elementsOf(model, own, scope));
  const fills: DrawingPrimitive[] = [];
  const lines: DrawingPrimitive[] = [];
  for (const level of [...levels].reverse()) {
    const elements = elementsOf(model, level, scope);
    const area = footprint(model, elements);
    const seen = [
      ...edgesOf(source, area.flat()),
      ...roofBoards(source, elements),
      ...plantsAndGround(source, elements, scope),
    ];
    for (const { a, b, style } of seen)
      for (const [p, q] of outsideCover(a, b, cover))
        lines.push({ kind: "line", source, a: p, b: q, style });
    fills.unshift(
      ...area.map(([ring = [], ...holes]): DrawingPrimitive => ({
        kind: "fill",
        source,
        ring,
        ...(holes.length === 0 ? {} : { holes }),
        tone: "below",
        style: "below",
      })),
    );
    cover = unionPolygons([...cover, ...area]);
  }
  return [...fills, ...lines];
};
