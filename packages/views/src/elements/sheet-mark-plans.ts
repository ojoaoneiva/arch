/**
 * North arrow and scale bar in plan (M5B.8). Sizes are paper sizes at 1:50, like the room
 * labels: a 9.5 mm circle with a thick needle from its centre to the north and "N" past its tip,
 * both turned to the project's north (design reference plan, M5C.12); a 1.5 mm bar of alternating
 * solid and open blocks with its lengths under the marks, in metres in the interface language.
 */
import {
  NORTH_ARROW,
  SCALE_BAR,
  SCALE_BAR_DEFAULT_SCALE,
  vec2,
  type Element,
  type NorthArrowProps,
  type ScaleBarProps,
  type Vec2,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";

const RADIUS = 240;
const NEEDLE = 24;
const NORTH_TEXT = 170;
const BAR = 75;
const LABEL = 100;

const rotate = (c: Vec2, angle: number, p: Vec2): Vec2 => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return vec2(c.x + p.x * cos - p.y * sin, c.y + p.x * sin + p.y * cos);
};

interface LabelLook {
  readonly bold?: boolean;
  readonly height?: number;
}

const label = (
  source: Element["id"],
  at: Vec2,
  value: string,
  { bold = false, height = LABEL }: LabelLook = {},
): DrawingPrimitive & { kind: "text" } => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height,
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
    const tip = RADIUS * 0.92;
    const n = label(element.id, at(-NORTH_TEXT * 0.05, RADIUS * 1.25), "N", { height: NORTH_TEXT });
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
          at(0, tip),
          at(-NEEDLE, tip - NEEDLE),
          at(-NEEDLE, 0),
          at(NEEDLE, 0),
          at(NEEDLE, tip - NEEDLE),
        ],
        tone: "cut",
        style: "detail",
      },
      { ...n, rotation: turn },
    ];
  },
};

/** Paper sizes are for 1:50; a bar for another scale grows or shrinks with it. */
const sizeOf = (p: ScaleBarProps): number => (p.scale ?? SCALE_BAR_DEFAULT_SCALE) / 50;

const barBlocks = (source: Element["id"], p: ScaleBarProps): DrawingPrimitive[] => {
  const { position: o, marks } = p;
  const bar = BAR * sizeOf(p);
  const end = marks.at(-1) ?? 0;
  const out: DrawingPrimitive[] = [];
  marks.slice(1).forEach((to, i) => {
    const from = marks[i] ?? 0;
    const ring = [
      vec2(o.x + from, o.y),
      vec2(o.x + to, o.y),
      vec2(o.x + to, o.y + bar),
      vec2(o.x + from, o.y + bar),
    ];
    if (i % 2 === 0) out.push({ kind: "fill", source, ring, tone: "cut", style: "detail" });
  });
  for (const y of [o.y, o.y + bar])
    out.push({ kind: "line", source, a: vec2(o.x, y), b: vec2(o.x + end, y), style: "detail" });
  for (const m of marks)
    out.push({
      kind: "line",
      source,
      a: vec2(o.x + m, o.y),
      b: vec2(o.x + m, o.y + bar),
      style: "detail",
    });
  return out;
};

/**
 * The scale bar (M5B.8; M5C.11, ADR-058): graphic, alternating blocks with their lengths in
 * metres under the marks; or numeric, "1:50" written at the bar's start.
 */
export const createScaleBarPlan = (
  formatMetres: (metres: number) => string,
): PlanRepresentation => ({
  kind: SCALE_BAR,
  draw: (element) => {
    const p = element.props as unknown as ScaleBarProps;
    const k = sizeOf(p);
    const { position: o, marks } = p;
    if (p.form === "numeric") {
      const scale = String(p.scale ?? SCALE_BAR_DEFAULT_SCALE);
      const at = vec2(o.x, o.y);
      return [
        {
          ...label(element.id, at, `1:${scale}`, { bold: true, height: LABEL * 1.5 * k }),
          align: "left",
        },
      ];
    }
    const labels = marks.map((m, i) => {
      const value = formatMetres(m / 1000);
      const text = i === marks.length - 1 ? `${value} m` : value;
      return label(element.id, vec2(o.x + m, o.y - LABEL * 1.6 * k), text, { height: LABEL * k });
    });
    return [...barBlocks(element.id, p), ...labels];
  },
});
