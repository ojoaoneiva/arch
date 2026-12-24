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

const BUBBLE = 250;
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

const drawAxis = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as GridAxisProps;
  const length = Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y);
  if (length === 0) return [];
  const dir = vec2((p.b.x - p.a.x) / length, (p.b.y - p.a.y) / length);
  const ends = [
    vec2(p.a.x - dir.x * BUBBLE, p.a.y - dir.y * BUBBLE),
    vec2(p.b.x + dir.x * BUBBLE, p.b.y + dir.y * BUBBLE),
  ];
  return [
    { kind: "line", source: element.id, a: p.a, b: p.b, style: "beyond" },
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
