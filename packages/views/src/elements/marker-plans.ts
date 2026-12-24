/**
 * Grid axes, level marks and comments in plan (M5.2, M5.10). An axis is a thin line with its
 * label in a circle at both ends; a level mark is a quartered circle with the level next to it
 * ("+2,92", formatted by the caller in the interface language); a comment is a red pin with its
 * first line of text. Hidden comments draw nothing.
 */
import {
  COMMENT,
  GRID_AXIS,
  LEVEL_MARK,
  vec2,
  type CommentProps,
  type Element,
  type GridAxisProps,
  type LevelMarkProps,
  type Vec2,
} from "@grafita/core";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";

const BUBBLE = 220;
/** The axis line, dash-dot (design standard: drawn only outside the plan, see `stub`). */
const DASH_DOT = [320, 70, 30, 70] as const;
const TEXT = 100;
const MARK = 120;
/** The axis letter fills its bubble (design: 9 mm circle at 1:50). */
const AXIS_TEXT = 220;

const circle = (
  source: Element["id"],
  center: Vec2,
  radius: number,
  style: LineStyle,
): DrawingPrimitive => ({
  kind: "arc",
  source,
  center,
  radius,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style,
});

interface Label {
  readonly at: Vec2;
  readonly value: string;
  readonly style: LineStyle;
  readonly align?: "left" | "center";
}

const text = (
  source: Element["id"],
  { at, value, style, align = "center" }: Label,
): DrawingPrimitive => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height: TEXT,
  rotation: 0,
  align,
  style,
});

/** Dash-dot pieces of the axis between distances `from` and `to` along it. */
const dashDot = (
  source: Element["id"],
  along: (s: number) => Vec2,
  from: number,
  to: number,
): DrawingPrimitive[] => {
  const out: DrawingPrimitive[] = [];
  let s = from;
  for (let i = 0; s < to; i += 1) {
    const step = DASH_DOT[i % DASH_DOT.length] as number;
    const end = Math.min(s + step, to);
    if (i % 2 === 0)
      out.push({ kind: "line", source, a: along(s), b: along(end), style: "beyond" });
    s = end;
  }
  return out;
};

const drawAxis = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as GridAxisProps;
  const length = Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y);
  if (length === 0) return [];
  const dir = vec2((p.b.x - p.a.x) / length, (p.b.y - p.a.y) / length);
  const ends = [
    vec2(p.a.x - dir.x * BUBBLE, p.a.y - dir.y * BUBBLE),
    vec2(p.b.x + dir.x * BUBBLE, p.b.y + dir.y * BUBBLE),
  ];
  const along = (s: number): Vec2 => vec2(p.a.x + dir.x * s, p.a.y + dir.y * s);
  const runs: (readonly [number, number])[] =
    p.stub === undefined || 2 * p.stub >= length
      ? [[0, length]]
      : [
          [0, p.stub],
          [length - p.stub, length],
        ];
  return [
    ...runs.flatMap(([from, to]) => dashDot(element.id, along, from, to)),
    ...ends.flatMap((center) => [
      circle(element.id, center, BUBBLE, "detail"),
      {
        ...text(element.id, {
          at: vec2(center.x, center.y - AXIS_TEXT * 0.36),
          value: p.label,
          style: "detail",
        }),
        height: AXIS_TEXT,
      },
    ]),
  ];
};

const levelMark =
  (formatLevel: (mm: number) => string) =>
  (element: Element): readonly DrawingPrimitive[] => {
    const p = element.props as unknown as LevelMarkProps;
    const { x, y } = p.position;
    const quarter = (k: number): DrawingPrimitive => ({
      kind: "fill",
      source: element.id,
      ring: [p.position, vec2(x + k * MARK, y), vec2(x, y + k * MARK)],
      tone: "cut",
      style: "detail",
    });
    const label = { at: vec2(x + MARK * 1.5, y - TEXT / 2), value: formatLevel(p.level) };
    return [
      circle(element.id, p.position, MARK, "detail"),
      quarter(1),
      quarter(-1),
      text(element.id, { ...label, style: "detail", align: "left" }),
    ];
  };

const drawComment = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as CommentProps;
  if (p.hidden) return [];
  const first = p.text.split("\n", 1)[0] as string;
  const short = first.length > 40 ? `${first.slice(0, 39)}…` : first;
  const tip = vec2(p.position.x + MARK * 2, p.position.y + MARK * 2);
  return [
    circle(element.id, p.position, MARK, "note"),
    { kind: "line", source: element.id, a: p.position, b: tip, style: "note" },
    text(element.id, {
      at: vec2(tip.x + MARK * 0.4, tip.y),
      value: short,
      style: "note",
      align: "left",
    }),
  ];
};

export const createMarkerPlans = (
  formatLevel: (mm: number) => string,
): readonly PlanRepresentation[] => [
  { kind: GRID_AXIS, draw: drawAxis },
  { kind: LEVEL_MARK, draw: levelMark(formatLevel) },
  { kind: COMMENT, draw: drawComment },
];
