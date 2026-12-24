/**
 * What a section adds around the building ("Corte · referência principal", M5C.14): the grid
 * axes the section line crosses, a lettered bubble above and below the building on the same
 * line as in the plan, each with a short dashed stub towards it; and, at the bottom left, the
 * view's name as its title in bold capitals with the graphic scale under it. Everything comes
 * from the model: the axes are the plan's grid axes, the title is the view's name.
 */
import {
  GRID_AXIS,
  RAMP,
  TERRAIN,
  type ElementId,
  type GridAxisProps,
  type Model,
  type Vec2,
  type View,
  type ViewLine,
} from "@grafita/core";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { sectionFrame } from "./section-frame.ts";
import type { ViewFormat } from "./view-format.ts";

const BUBBLE = 220;
const AXIS_TEXT = 220;
/** Bubble centres stand this far past the building, top and bottom. */
const AXIS_REACH = 1500;
const STUB = 700;
const DASH = { on: 120, off: 80 } as const;
const TITLE = { height: 320, below: 1500 } as const;
const BAR = { height: 60, gap: 220, text: 130 } as const;

export interface DrawnBox {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/** The building's box in the drawing; the terrain and the site's ramp run past it, unmeasured. */
export const drawnBox = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
): DrawnBox | undefined => {
  const site = new Set([TERRAIN, RAMP]);
  const built = drawn.filter((p) => !site.has(model.elements.get(p.source)?.kind ?? ""));
  const points = built.flatMap((p) => {
    if (p.kind === "line") return [p.a, p.b];
    return p.kind === "fill" ? p.ring : [];
  });
  if (points.length === 0) return undefined;
  const xs = points.map((q) => q.x);
  const ys = points.map((q) => q.y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    bottom: Math.min(...ys),
    top: Math.max(...ys),
  };
};

/** Where the axis a → b crosses the section line, along it (undefined when parallel). */
const crossing = (line: ViewLine, axis: GridAxisProps): number | undefined => {
  const frame = sectionFrame(line);
  const p = frame.project(axis.a.x, axis.a.y, 0);
  const q = frame.project(axis.b.x, axis.b.y, 0);
  if (Math.abs(q.t - p.t) < 1e-6) return undefined;
  const k = -p.t / (q.t - p.t);
  return p.s + (q.s - p.s) * k;
};

const dashes = (source: ElementId, s: number, from: number, to: number): DrawingPrimitive[] => {
  const out: DrawingPrimitive[] = [];
  for (let z = from; z < to; z += DASH.on + DASH.off) {
    const a = { x: s, y: z };
    out.push({
      kind: "line",
      source,
      a,
      b: { x: s, y: Math.min(z + DASH.on, to) },
      style: "beyond",
    });
  }
  return out;
};

const bubble = (source: ElementId, center: Vec2, label: string): DrawingPrimitive[] => [
  {
    kind: "arc",
    source,
    center,
    radius: BUBBLE,
    startAngle: 0,
    sweep: 2 * Math.PI,
    style: "detail",
  },
  {
    kind: "text",
    source,
    position: { x: center.x, y: center.y - AXIS_TEXT * 0.36 },
    text: label,
    height: AXIS_TEXT,
    rotation: 0,
    align: "center",
    style: "detail",
  },
];

/** The grid axes crossed by the section, lettered above and below the building. */
export const sectionAxes = (model: Model, view: View, box: DrawnBox): DrawingPrimitive[] => {
  const line = view.line;
  if (line === undefined) return [];
  return [...model.elements.values()]
    .filter((e) => e.kind === GRID_AXIS)
    .flatMap((element) => {
      const axis = element.props as unknown as GridAxisProps;
      const s = crossing(line, axis);
      if (s === undefined || s < box.left - BUBBLE || s > box.right + BUBBLE) return [];
      const [top, bottom] = [box.top + AXIS_REACH, box.bottom - AXIS_REACH];
      return [
        ...bubble(element.id, { x: s, y: top }, axis.label),
        ...dashes(element.id, s, top - BUBBLE - STUB, top - BUBBLE),
        ...bubble(element.id, { x: s, y: bottom }, axis.label),
        ...dashes(element.id, s, bottom + BUBBLE, bottom + BUBBLE + STUB),
      ];
    });
};

const label = (source: ElementId, at: Vec2, value: string, height: number): TextPrimitive => ({
  kind: "text",
  source,
  position: at,
  text: value,
  height,
  rotation: 0,
  align: "left",
  style: "detail",
});

/** The graphic scale at 1:50: 0 · 0,5 · 1 · 2 m, black and white blocks. */
const scaleBar = (source: ElementId, x: number, y: number, format: ViewFormat) => {
  const marks = [0, 500, 1000, 2000];
  const blocks = marks.slice(1).map((to, i) => {
    const from = marks[i] as number;
    const ring = [
      { x: x + from, y },
      { x: x + to, y },
      { x: x + to, y: y + BAR.height },
      { x: x + from, y: y + BAR.height },
    ];
    const tone = i === 1 ? ("paper" as const) : ("cut" as const);
    return { kind: "fill", source, ring, tone, style: "detail" } as const;
  });
  const outline: DrawingPrimitive[] = [
    { kind: "line", source, a: { x, y }, b: { x: x + 2000, y }, style: "detail" },
  ];
  const texts = marks.map((m) =>
    label(
      source,
      { x: x + m - 30, y: y - BAR.gap },
      format.decimal(m / 1000, m === 500 ? 1 : 0),
      BAR.text,
    ),
  );
  return [...blocks, ...outline, ...texts];
};

/** The view's name as its title, bottom left, and the graphic scale under it. */
export const sectionTitle = (view: View, box: DrawnBox, format: ViewFormat): DrawingPrimitive[] => {
  const source = view.id as unknown as ElementId;
  const y = box.bottom - AXIS_REACH - BUBBLE - TITLE.below;
  return [
    { ...label(source, { x: box.left, y }, view.name.toUpperCase(), TITLE.height), bold: true },
    ...scaleBar(source, box.left, y - TITLE.height * 0.9, format),
  ];
};
