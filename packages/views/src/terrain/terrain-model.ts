/**
 * The terrain in plan and in 3D (M5.1). Plan: the lot boundary, the setback inside it (dashed),
 * the contour lines (thin, every fifth heavier) and each spot as a small cross with its height.
 * 3D: the triangulated surface. Both come from the same TIN (geometry/terrain).
 */
import {
  TERRAIN,
  vec2,
  type Element,
  type Model,
  type TerrainProps,
  type Vec2,
} from "@grafita/core";
import { contourSegments, offsetPolyline, terrainTin, tinMesh } from "@grafita/geometry";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { finishMaterial } from "../bim/finish-materials.ts";

const CROSS = 80;
const TEXT = 100;

const ring = (source: Element["id"], points: readonly Vec2[], style: LineStyle) =>
  points.map((a, i): DrawingPrimitive => ({
    kind: "line",
    source,
    a,
    b: points[(i + 1) % points.length] as Vec2,
    style,
  }));

const turning = (points: readonly Vec2[]): number => {
  let sum = 0;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] as Vec2;
    sum += a.x * b.y - b.x * a.y;
  });
  return Math.sign(sum);
};

/** The setback line, `distance` inside the boundary whichever way it was drawn. */
export const setbackRing = (boundary: readonly Vec2[], distance: number): readonly Vec2[] =>
  offsetPolyline(boundary, true, distance * turning(boundary));

const spot = (source: Element["id"], p: Vec2, label: string): readonly DrawingPrimitive[] => [
  {
    kind: "line",
    source,
    a: vec2(p.x - CROSS, p.y - CROSS),
    b: vec2(p.x + CROSS, p.y + CROSS),
    style: "detail",
  },
  {
    kind: "line",
    source,
    a: vec2(p.x - CROSS, p.y + CROSS),
    b: vec2(p.x + CROSS, p.y - CROSS),
    style: "detail",
  },
  {
    kind: "text",
    source,
    position: vec2(p.x + CROSS * 1.5, p.y),
    text: label,
    height: TEXT,
    rotation: 0,
    align: "left",
    style: "detail",
  },
];

/** The terrain plan; `formatLevel` writes a height in mm as the interface does ("+1,25"). */
export const createTerrainPlan = (formatLevel: (mm: number) => string): PlanRepresentation => ({
  kind: TERRAIN,
  draw: (element) => {
    const p = element.props as unknown as TerrainProps;
    const tin = terrainTin(p.boundary, p.points);
    const contours = contourSegments(tin, p.interval).map((c): DrawingPrimitive => ({
      kind: "line",
      source: element.id,
      a: c.a,
      b: c.b,
      style: c.major ? "detail" : "hatch",
    }));
    return [
      ...ring(element.id, p.boundary, "detail"),
      ...(p.setback > 0 ? ring(element.id, setbackRing(p.boundary, p.setback), "beyond") : []),
      ...contours,
      ...p.points.flatMap((s) => spot(element.id, vec2(s.x, s.y), formatLevel(s.z))),
    ];
  },
});

export const TERRAIN_SOLIDS: readonly SolidRepresentation[] = [
  {
    kind: TERRAIN,
    solids: (element: Element, model: Model): readonly Solid[] => {
      const p = element.props as unknown as TerrainProps;
      const mesh = tinMesh(terrainTin(p.boundary, p.points));
      if (mesh.indices.length === 0) return [];
      const cover = finishMaterial(p.cover, model.project);
      const solid: Solid = { source: element.id, mesh, material: "terrain" };
      if (cover === undefined) return [solid];
      const { pattern, sheen, relief, texture } = cover;
      const finish = { pattern, sheen, relief, ...(texture === undefined ? {} : { texture }) };
      return [{ ...solid, color: cover.color, finish }];
    },
  },
];
