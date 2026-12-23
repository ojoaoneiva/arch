/**
 * Columns and footings in plan and 3D (M5.11). A column is cut by the plan: a dark fill with its
 * outline. A footing lies below the floor: dashed ("beyond") outline only. Both turn about
 * their point; a round column is a 32-sided prism in 3D.
 */
import {
  COLUMN,
  FOUNDATION,
  vec2,
  type ColumnProps,
  type Element,
  type FoundationProps,
  type Vec2,
} from "@grafita/core";
import { extrude } from "@grafita/geometry";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";

const CIRCLE_SIDES = 32;

/** The rectangle `width` × `depth` centred on the point, turned by `rotation`. */
export const placedRect = (
  position: Vec2,
  rotation: number,
  width: number,
  depth: number,
): readonly Vec2[] => {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x = 0, y = 0]) => {
    const lx = (x * width) / 2;
    const ly = (y * depth) / 2;
    return vec2(position.x + lx * c - ly * s, position.y + lx * s + ly * c);
  });
};

const circleRing = (center: Vec2, radius: number): readonly Vec2[] =>
  Array.from({ length: CIRCLE_SIDES }, (_, i) => {
    const angle = (2 * Math.PI * i) / CIRCLE_SIDES;
    return vec2(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
  });

export const columnRing = (p: ColumnProps): readonly Vec2[] =>
  p.shape === "circle"
    ? circleRing(p.position, p.width / 2)
    : placedRect(p.position, p.rotation, p.width, p.depth);

/** The closed outline of a ring as lines. */
export const outline = (
  source: Element["id"],
  ring: readonly Vec2[],
  style: LineStyle,
): DrawingPrimitive[] =>
  ring.map((a, i) => ({ kind: "line", source, a, b: ring[(i + 1) % ring.length] ?? a, style }));

const drawColumn = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as ColumnProps;
  const ring = columnRing(p);
  if (p.shape === "circle") {
    return [
      { kind: "fill", source: element.id, ring, tone: "cut", style: "detail" },
      {
        kind: "arc",
        source: element.id,
        center: p.position,
        radius: p.width / 2,
        startAngle: 0,
        sweep: 2 * Math.PI,
        style: "detail",
      },
    ];
  }
  return [
    { kind: "fill", source: element.id, ring, tone: "cut", style: "detail" },
    ...outline(element.id, ring, "detail"),
  ];
};

const drawFoundation = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as FoundationProps;
  return outline(element.id, placedRect(p.position, p.rotation, p.width, p.depth), "beyond");
};

export const columnPlan: PlanRepresentation = { kind: COLUMN, draw: drawColumn };
export const foundationPlan: PlanRepresentation = { kind: FOUNDATION, draw: drawFoundation };

export const STRUCTURE_SOLIDS: readonly SolidRepresentation[] = [
  {
    kind: COLUMN,
    solids: (element: Element): readonly Solid[] => {
      const p = element.props as unknown as ColumnProps;
      const mesh = extrude(columnRing(p), p.baseOffset, p.baseOffset + p.height);
      return [{ source: element.id, mesh, material: "structure" }];
    },
  },
  {
    kind: FOUNDATION,
    solids: (element: Element): readonly Solid[] => {
      const p = element.props as unknown as FoundationProps;
      const ring = placedRect(p.position, p.rotation, p.width, p.depth);
      return [
        {
          source: element.id,
          mesh: extrude(ring, p.top - p.thickness, p.top),
          material: "structure",
        },
      ];
    },
  },
];
