/**
 * North arrow and scale bar in plan (M5B.8). Sizes are paper sizes at 1:50, like the room
 * labels: a 16 mm circle with a filled needle and "N" above it; a 1.5 mm bar of alternating
 * solid and open blocks with its lengths under the marks, in metres in the interface language.
 */
import {
  NORTH_ARROW,
  SCALE_BAR,
  vec2,
  type Element,
  type NorthArrowProps,
  type ScaleBarProps,
  type Vec2,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";

const RADIUS = 400;
const BAR = 75;
const LABEL = 100;

const rotate = (c: Vec2, angle: number, p: Vec2): Vec2 => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return vec2(c.x + p.x * cos - p.y * sin, c.y + p.x * sin + p.y * cos);
};

const label = (source: Element["id"], at: Vec2, value: string, bold = false): DrawingPrimitive => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height: LABEL,
  rotation: 0,
  align: "center",
  style: "detail",
  ...(bold ? { bold: true as const } : {}),
});

export const northArrowPlan: PlanRepresentation = {
  kind: NORTH_ARROW,
  draw: (element, scope) => {
    const { position: c } = element.props as unknown as NorthArrowProps;
    const turn = scope.model.project.north ?? 0;
    const at = (x: number, y: number): Vec2 => rotate(c, turn, vec2(x, y));
    const tip = at(0, RADIUS * 0.85);
    return [
      {
        kind: "arc",
        source: element.id,
        center: c,
        radius: RADIUS,
        startAngle: 0,
        sweep: 2 * Math.PI,
        style: "detail",
      },
      {
        kind: "fill",
        source: element.id,
        ring: [
          tip,
          at(-RADIUS * 0.3, -RADIUS * 0.7),
          at(0, -RADIUS * 0.4),
          at(RADIUS * 0.3, -RADIUS * 0.7),
        ],
        tone: "cut",
        style: "detail",
      },
      label(element.id, at(0, RADIUS * 1.25), "N", true),
    ];
  },
};

export const createScaleBarPlan = (
  formatMetres: (metres: number) => string,
): PlanRepresentation => ({
  kind: SCALE_BAR,
  draw: (element) => {
    const { position: o, marks } = element.props as unknown as ScaleBarProps;
    const out: DrawingPrimitive[] = [];
    const end = marks.at(-1) ?? 0;
    marks.slice(1).forEach((to, i) => {
      const from = marks[i] ?? 0;
      const ring = [
        vec2(o.x + from, o.y),
        vec2(o.x + to, o.y),
        vec2(o.x + to, o.y + BAR),
        vec2(o.x + from, o.y + BAR),
      ];
      if (i % 2 === 0)
        out.push({ kind: "fill", source: element.id, ring, tone: "cut", style: "detail" });
    });
    for (const [a, b] of [
      [vec2(o.x, o.y), vec2(o.x + end, o.y)],
      [vec2(o.x, o.y + BAR), vec2(o.x + end, o.y + BAR)],
    ] as const)
      out.push({ kind: "line", source: element.id, a, b, style: "detail" });
    marks.forEach((m, i) => {
      out.push({
        kind: "line",
        source: element.id,
        a: vec2(o.x + m, o.y),
        b: vec2(o.x + m, o.y + BAR),
        style: "detail",
      });
      const text = i === marks.length - 1 ? `${formatMetres(m / 1000)} m` : formatMetres(m / 1000);
      out.push(label(element.id, vec2(o.x + m, o.y - LABEL * 1.6), text));
    });
    return out;
  },
});
