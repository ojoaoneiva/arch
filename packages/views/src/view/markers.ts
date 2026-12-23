/**
 * Section and elevation marks in plan (M3.4): drawn from the saved views, so a mark always
 * matches its view (associative by construction). A section shows its line ends with a bubble
 * and an arrow towards where it looks; an elevation a bubble with an arrow at its middle.
 */
import type { ElementId, LevelId, Model, Vec2, View } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";

const R = 160;
const END = 450;

/** The mark's label: the last word of the view's name ("Corte AA" -> "AA"). */
export const markerLabel = (view: View): string => view.name.trim().split(/\s+/).pop() ?? "";

const bubble = (source: ElementId, c: Vec2, look: Vec2, label: string): DrawingPrimitive[] => {
  const tip = { x: c.x + look.x * (R + 140), y: c.y + look.y * (R + 140) };
  const side = { x: -look.y * R * 0.75, y: look.x * R * 0.75 };
  return [
    {
      kind: "fill",
      source,
      ring: [{ x: c.x + side.x, y: c.y + side.y }, tip, { x: c.x - side.x, y: c.y - side.y }],
      tone: "note",
      style: "note",
    },
    {
      kind: "fill",
      source,
      ring: Array.from({ length: 16 }, (_, i) => ({
        x: c.x + R * Math.cos((i * Math.PI) / 8),
        y: c.y + R * Math.sin((i * Math.PI) / 8),
      })),
      tone: "paper",
      style: "note",
    },
    { kind: "arc", source, center: c, radius: R, startAngle: 0, sweep: 2 * Math.PI, style: "note" },
    {
      kind: "text",
      source,
      position: { x: c.x, y: c.y - 45 },
      text: label,
      height: 100,
      rotation: 0,
      align: "center",
      style: "note",
    },
  ];
};

const markOf = (view: View): DrawingPrimitive[] => {
  if (view.line === undefined) return [];
  const { a, b } = view.line;
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  const u = { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
  const look = { x: -u.y, y: u.x };
  const source = view.id as unknown as ElementId;
  const label = markerLabel(view);
  if (view.kind === "elevation")
    return bubble(source, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, look, label);
  const at = (p: Vec2, k: number): Vec2 => ({ x: p.x + u.x * k, y: p.y + u.y * k });
  return [
    { kind: "line", source, a, b: at(a, END), style: "note" },
    { kind: "line", source, a: at(b, -END), b, style: "note" },
    ...bubble(source, at(a, -R), look, label),
    ...bubble(source, at(b, R), look, label),
  ];
};

/** Marks of every section and elevation drawn on the level. */
export const viewMarkers = (model: Model, levelId: LevelId): DrawingPrimitive[] =>
  [...model.views.values()].filter((v) => v.levelId === levelId).flatMap(markOf);
