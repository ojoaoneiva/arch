/**
 * The selected wall in Selecionar (M5B.2, design "Ferramenta Parede · parede selecionada"):
 * a grip at each end and temporary dimensions in red: the wall's length beside it, the clear
 * distance from each face to the next wall, and from each end to the wall it points at.
 * A click on a grip takes that end; the next click puts it there (click, then click, like the
 * room name), and the wall is stretched by one command.
 *
 * Geometry note: the distances are rays. From a point on a face, the ray goes along the face's
 * normal (n = (−dir.y, dir.x) for the left face, −n for the right); each other wall's drawn
 * line it crosses gives a distance, and the nearest is the clear span. Ends cast along ±dir.
 */
import {
  DEFAULT_TEXT_HEIGHT,
  setElementProps,
  WALL,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import {
  dimensionPrimitives,
  wallInfo,
  type DrawingPrimitive,
  type WallInfo,
} from "@grafita/views";
import { PREVIEW_SOURCE, type ToolContext, type ToolStep } from "./tool.ts";

export const WALL_GRIP_HINTS = {
  selected: "hint.wallSelected",
  stretch: "hint.wallStretch",
} as const;

const LENGTH_GAP = 450;
const FARTHEST = 20_000;
const SHORTEST = 20;
type End = "start" | "end";

const add = (p: Vec2, d: Vec2, k: number): Vec2 => ({ x: p.x + d.x * k, y: p.y + d.y * k });

/** The distance along `d` from `p` where it crosses segment ab, if it does. */
const crossing = (p: Vec2, d: Vec2, a: Vec2, b: Vec2): number | undefined => {
  const e = { x: b.x - a.x, y: b.y - a.y };
  const den = d.x * e.y - d.y * e.x;
  if (Math.abs(den) < 1e-9) return undefined;
  const t = ((a.x - p.x) * e.y - (a.y - p.y) * e.x) / den;
  const u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / den;
  return u >= 0 && u <= 1 && t > 1 && t < FARTHEST ? t : undefined;
};

/** Distance along `d` from `p` to the first line of another wall, if one is near enough. */
const ray = (c: ToolContext, self: ElementId, p: Vec2, d: Vec2): number | undefined => {
  let best: number | undefined;
  for (const q of c.primitives) {
    if (q.kind !== "line" || q.source === self || c.model.elements.get(q.source)?.kind !== WALL)
      continue;
    const t = crossing(p, d, q.a, q.b);
    if (t !== undefined && (best === undefined || t < best)) best = t;
  }
  return best;
};

const dimension = (c: ToolContext, a: Vec2, b: Vec2, offset = 0): DrawingPrimitive[] =>
  dimensionPrimitives(
    PREVIEW_SOURCE,
    { points: [a, b], offset, textHeight: DEFAULT_TEXT_HEIGHT },
    c.formatLength,
  ).map((p) => ({ ...p, style: "preview" }));

const grip = (center: Vec2, radius: number): DrawingPrimitive => ({
  kind: "arc",
  source: PREVIEW_SOURCE,
  center,
  radius,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style: "preview",
});

const clearances = (c: ToolContext, w: WallInfo): DrawingPrimitive[] => {
  const { start, end } = w.props;
  const n = { x: -w.dir.y, y: w.dir.x };
  const station = add(start, w.dir, w.length * 0.3);
  const casts: [Vec2, Vec2][] = [
    [add(station, n, w.left), n],
    [add(station, n, -w.right), { x: -n.x, y: -n.y }],
    [start, { x: -w.dir.x, y: -w.dir.y }],
    [end, w.dir],
  ];
  return casts.flatMap(([from, d]) => {
    const far = ray(c, w.element.id, from, d);
    return far === undefined || far < SHORTEST ? [] : dimension(c, from, add(from, d, far));
  });
};

/** The selected wall, when exactly one wall is selected. */
export const selectedWall = (c: ToolContext): WallInfo | undefined => {
  if (c.selection.size !== 1) return undefined;
  const [id] = c.selection;
  const wall = id === undefined ? undefined : c.model.elements.get(id);
  return wall?.kind === WALL ? wallInfo(c.model, wall) : undefined;
};

/** Grips, length and clear distances of the selected wall. */
export const wallMarks = (c: ToolContext, w: WallInfo): DrawingPrimitive[] => [
  grip(w.props.start, c.toleranceMm * 0.6),
  grip(w.props.end, c.toleranceMm * 0.6),
  ...dimension(c, w.props.start, w.props.end, -(w.right + LENGTH_GAP)),
  ...clearances(c, w),
];

const near = (a: Vec2, b: Vec2, r: number): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= r;

/** Grip dragging: a click on an end takes it, the next click drops it. */
export interface WallGrips {
  readonly reset: () => void;
  /** An end was taken and not put down yet. */
  readonly holding: () => boolean;
  readonly down: (c: ToolContext, point: Vec2) => ToolStep | undefined;
  readonly move: (c: ToolContext, point: Vec2) => ToolStep | undefined;
}

export const createWallGrips = (): WallGrips => {
  let held: { readonly id: ElementId; readonly end: End } | undefined;
  return {
    reset: () => {
      held = undefined;
    },
    holding: () => held !== undefined,
    /** The step of a click: takes a grip, drops a held one, or undefined (not a grip). */
    down: (c: ToolContext, point: Vec2): ToolStep | undefined => {
      if (held !== undefined) {
        const wall = c.model.elements.get(held.id);
        const step: ToolStep = { hintKey: WALL_GRIP_HINTS.selected, preview: [] };
        const command =
          wall === undefined
            ? undefined
            : setElementProps(wall.id, { ...wall.props, [held.end]: point });
        held = undefined;
        return command === undefined ? step : { ...step, command };
      }
      const w = selectedWall(c);
      if (w === undefined) return undefined;
      const end = (["start", "end"] as const).find((e) => near(w.props[e], point, c.toleranceMm));
      if (end === undefined) return undefined;
      held = { id: w.element.id, end };
      return {
        hintKey: WALL_GRIP_HINTS.stretch,
        preview: [],
        anchor: end === "start" ? w.props.end : w.props.start,
      };
    },
    /** The step of a move: the held end follows, or the marks of the selected wall. */
    move: (c: ToolContext, point: Vec2): ToolStep | undefined => {
      const w = selectedWall(c);
      if (w === undefined) return undefined;
      if (held === undefined)
        return { hintKey: WALL_GRIP_HINTS.selected, preview: wallMarks(c, w) };
      const fixed = held.end === "start" ? w.props.end : w.props.start;
      return {
        hintKey: WALL_GRIP_HINTS.stretch,
        preview: [
          ...dimension(c, fixed, point, -(w.right + LENGTH_GAP)),
          grip(point, c.toleranceMm * 0.6),
          { kind: "line", source: PREVIEW_SOURCE, a: fixed, b: point, style: "preview" },
        ],
        anchor: fixed,
      };
    },
  };
};
