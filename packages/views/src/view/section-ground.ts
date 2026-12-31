/**
 * The ground of a section in the joined styles (M10.24): a solid below the terrain's cut line,
 * or below the lowest level when no terrain is modelled, left out under and inside the building.
 * An elevation only gets its line.
 *
 * What counts as "inside": the column above each cut slab. A slab spans the rooms it carries, so
 * from its underside upwards there is building, not earth.
 */
import { TERRAIN, type ElementId, type Model, type Vec2, type View } from "@grafita/core";
import { differenceRings, type Ring } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { DrawnBox } from "./section-annotations.ts";
import type { Tri } from "./occluder-grid.ts";
import type { Segment } from "./section-cut.ts";

/** Earth drawn below its line, and past the building on flat ground. */
const DEPTH = 700;
const OVERHANG = 1500;
/** A cut ring this wide is a slab, not a wall. */
const SLAB_WIDTH = 1000;
const SKY = 1e5;

const spanOf = (values: readonly number[]): readonly [number, number] => [
  Math.min(...values),
  Math.max(...values),
];

const columns = (cuts: readonly Ring[]): (readonly Ring[])[] =>
  cuts.flatMap((ring) => {
    const [left, right] = spanOf(ring.map((p) => p.x));
    if (right - left < SLAB_WIDTH) return [];
    const bottom = Math.min(...ring.map((p) => p.y));
    return [
      [
        [
          { x: left, y: bottom },
          { x: right, y: bottom },
          { x: right, y: SKY },
          { x: left, y: SKY },
        ],
      ],
    ];
  });

/** The ground's surface as one line from left to right. */
const surface = (model: Model, terrain: readonly Segment[], box: DrawnBox): readonly Vec2[] => {
  if (terrain.length > 0) return terrain.flat().sort((a, b) => a.x - b.x);
  const z = Math.min(...[...model.levels.values()].map((l) => l.elevation));
  if (!Number.isFinite(z)) return [];
  return [
    { x: box.left - OVERHANG, y: z },
    { x: box.right + OVERHANG, y: z },
  ];
};

const lines = (source: ElementId, points: readonly Vec2[]): DrawingPrimitive[] =>
  points.slice(1).map((b, i) => ({
    kind: "line",
    source,
    a: points[i] ?? b,
    b,
    style: "ground",
  }));

/** The edges of the kept ground that lie on its surface (not its sides, bottom or the building). */
const surfaceEdges = (source: ElementId, ring: Ring, top: Ring): DrawingPrimitive[] => {
  const heightAt = (x: number): number | undefined => {
    const i = top.findIndex((p, k) => k > 0 && x <= p.x && x >= (top[k - 1] as Vec2).x);
    if (i < 1) return undefined;
    const [a, b] = [top[i - 1] as Vec2, top[i] as Vec2];
    return b.x === a.x ? a.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  };
  const onTop = (p: Vec2): boolean => Math.abs((heightAt(p.x) ?? Infinity) - p.y) < 1;
  return ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length] as Vec2;
    if (Math.abs(a.x - b.x) < 1e-3 || !onTop(a) || !onTop(b)) return [];
    return lines(source, [a, b]);
  });
};

export interface GroundInput {
  readonly model: Model;
  readonly view: View;
  readonly box: DrawnBox;
  /** Where the plane cuts the terrain. */
  readonly terrain: readonly Segment[];
  /** The rings of what the plane cuts of the building. */
  readonly cuts: readonly Ring[];
}

export const styledGround = (input: GroundInput): DrawingPrimitive[] => {
  const { model, view, box, terrain, cuts } = input;
  const source = view.id as unknown as ElementId;
  const modelled = [...model.elements.values()].some((e) => e.kind === TERRAIN);
  if (modelled && terrain.length === 0 && view.kind === "section") return [];
  const top = surface(model, terrain, box);
  if (top.length < 2) return [];
  if (view.kind === "elevation") return lines(source, top);
  const bottom = Math.min(...top.map((p) => p.y)) - DEPTH;
  const [left, right] = [top[0] as Vec2, top.at(-1) as Vec2];
  const earth = [...top, { x: right.x, y: bottom }, { x: left.x, y: bottom }];
  return differenceRings(earth, columns(cuts)).flatMap(([ring = [], ...holes]) => [
    {
      kind: "fill",
      source,
      ring,
      ...(holes.length === 0 ? {} : { holes }),
      tone: "ground",
      style: "detail",
    } as const,
    ...surfaceEdges(source, ring, top),
  ]);
};

/** The earth an elevation's plane cuts, as what hides whatever stands below its line. */
export const groundCover = (terrain: readonly Segment[]): Tri[] =>
  terrain.flatMap(([a, b]): Tri[] => {
    const at = (s: number, z: number) => ({ s, z, t: 0 });
    const [p, q] = [at(a.x, a.y), at(b.x, b.y)];
    const [deepP, deepQ] = [at(a.x, a.y - SKY), at(b.x, b.y - SKY)];
    return [
      [p, q, deepQ],
      [p, deepQ, deepP],
    ];
  });
