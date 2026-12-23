/**
 * The drawings of a joinery detail (M4.3), each in its own frame of the detail sheet:
 * external and internal elevations (x along the width, up = z), plan from above, a side section
 * through the first module and an isometric wireframe. Coordinates are model millimetres; the
 * detail layout moves each drawing to its place.
 *
 * Isometric note: a point (x, y, z) goes to X = (x + y)·cos 30°, Y = (x − y)·sin 30° + z, with
 * y measured from the front, so the front face looks towards the lower left.
 */
import { vec2, type ElementId, type JoineryProps, type Vec2 } from "@grafita/core";
import type { DrawingPrimitive, FillTone, LineStyle } from "../primitives/primitives.ts";
import { joineryPanels, moduleEdges, type Panel } from "./joinery-panels.ts";

export interface Pen {
  readonly source: ElementId;
  readonly at: Vec2;
}

const line = (pen: Pen, a: Vec2, b: Vec2, style: LineStyle = "detail"): DrawingPrimitive => ({
  kind: "line",
  source: pen.source,
  a: vec2(pen.at.x + a.x, pen.at.y + a.y),
  b: vec2(pen.at.x + b.x, pen.at.y + b.y),
  style,
});

export const rect = (
  pen: Pen,
  r: { x: number; y: number; w: number; h: number },
  style: LineStyle = "detail",
): DrawingPrimitive[] => {
  const c = [
    vec2(r.x, r.y),
    vec2(r.x + r.w, r.y),
    vec2(r.x + r.w, r.y + r.h),
    vec2(r.x, r.y + r.h),
  ];
  return c.map((a, i) => line(pen, a, c[(i + 1) % 4] as Vec2, style));
};

const fill = (
  pen: Pen,
  r: { x: number; y: number; w: number; h: number },
  tone: FillTone,
): DrawingPrimitive => ({
  kind: "fill",
  source: pen.source,
  ring: [
    vec2(pen.at.x + r.x, pen.at.y + r.y),
    vec2(pen.at.x + r.x + r.w, pen.at.y + r.y),
    vec2(pen.at.x + r.x + r.w, pen.at.y + r.y + r.h),
    vec2(pen.at.x + r.x, pen.at.y + r.y + r.h),
  ],
  tone,
  style: "detail",
});

const front = (p: Panel): { x: number; y: number; w: number; h: number } => ({
  x: p.x,
  y: p.z,
  w: p.w,
  h: p.h,
});
const isFront = (p: Panel): boolean => p.role === "door" || p.role === "drawer";

/** Opening marks of a door: hinge side to the middle of the other side (dashed in Brazil). */
const doorMarks = (pen: Pen, p: Panel, hingeLeft: boolean): DrawingPrimitive[] => {
  const hinge = hingeLeft ? p.x : p.x + p.w;
  const free = hingeLeft ? p.x + p.w : p.x;
  const mid = vec2(free, p.z + p.h / 2);
  return [
    line(pen, vec2(hinge, p.z), mid, "hatch"),
    line(pen, vec2(hinge, p.z + p.h), mid, "hatch"),
  ];
};

const doorsMarked = (pen: Pen, props: JoineryProps, doors: readonly Panel[]): DrawingPrimitive[] =>
  doors.flatMap((door) => {
    const module = props.modules[door.module ?? 0];
    if (module?.doors !== "hinged") return [];
    const leaves = doors.filter((d) => d.module === door.module);
    const hingeLeft = leaves.length === 1 ? (door.module ?? 0) % 2 === 0 : leaves[0] === door;
    return doorMarks(pen, door, hingeLeft);
  });

/** Seen from the front with its doors and drawer fronts. */
export const externalElevation = (pen: Pen, props: JoineryProps): DrawingPrimitive[] => {
  const panels = joineryPanels(props);
  const width = moduleEdges(props.modules).at(-1) ?? 0;
  const fronts = panels.filter(isFront);
  return [
    ...rect(pen, { x: 0, y: props.plinth, w: width, h: props.height - props.plinth }),
    ...(props.plinth > 0 ? rect(pen, { x: 0, y: 0, w: width, h: props.plinth }) : []),
    ...fronts.flatMap((p) => rect(pen, front(p))),
    ...doorsMarked(
      pen,
      props,
      fronts.filter((p) => p.role === "door"),
    ),
  ];
};

/** Seen from the front without doors: carcass, dividers, shelves and drawers. */
export const internalElevation = (pen: Pen, props: JoineryProps): DrawingPrimitive[] =>
  joineryPanels(props)
    .filter((p) => p.role !== "door" && p.role !== "back")
    .flatMap((p) => rect(pen, front(p), p.role === "plinth" ? "hatch" : "detail"));

/** Seen from above; the front is at the bottom, facing the elevations under it. */
export const planFromAbove = (pen: Pen, props: JoineryProps): DrawingPrimitive[] => {
  const width = moduleEdges(props.modules).at(-1) ?? 0;
  const carcass = props.depth - props.thickness;
  const edges = moduleEdges(props.modules).slice(1, -1);
  return [
    ...rect(pen, { x: 0, y: 0, w: width, h: props.depth }),
    line(pen, vec2(0, props.thickness), vec2(width, props.thickness)),
    ...edges.map((x) =>
      line(pen, vec2(x, props.thickness), vec2(x, props.thickness + carcass), "hatch"),
    ),
  ];
};

/** Cut across the first module: boards it crosses are filled, x of the drawing = depth. */
export const sideSection = (pen: Pen, props: JoineryProps): DrawingPrimitive[] => {
  const first = props.modules[0]?.width ?? 0;
  const cut = first / 2;
  const crossed = joineryPanels(props).filter((p) => p.x <= cut && p.x + p.w >= cut);
  return crossed.flatMap((p) => {
    const r = { x: p.y, y: p.z, w: p.d, h: p.h };
    return [fill(pen, r, "cut-light"), ...rect(pen, r)];
  });
};

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;

const iso = (x: number, y: number, z: number): Vec2 => vec2((x + y) * COS30, (x - y) * SIN30 + z);

/** The 12 edges of a box as pairs of corner indexes (bit 0: x, bit 1: y, bit 2: z). */
const BOX_EDGES = [0, 1, 2, 4].flatMap((bit) =>
  [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => (c & bit) === 0 && bit !== 0).map((c) => [c, c | bit]),
);

const boxEdges = (pen: Pen, p: Panel, depth: number): DrawingPrimitive[] => {
  const corner = (c: number): Vec2 =>
    iso(p.x + (c & 1 ? p.w : 0), depth - p.y - (c & 2 ? p.d : 0), p.z + (c & 4 ? p.h : 0));
  return BOX_EDGES.map(([i = 0, j = 0]) => line(pen, corner(i), corner(j)));
};

/** Every board as a wireframe box, closed run (without the back for clarity). */
export const isometric = (pen: Pen, props: JoineryProps): DrawingPrimitive[] =>
  joineryPanels(props)
    .filter((p) => p.role !== "back")
    .flatMap((p) => boxEdges(pen, p, props.depth));

/** Width of the isometric drawing, to place what comes after it. */
export const isometricWidth = (props: JoineryProps): number =>
  ((moduleEdges(props.modules).at(-1) ?? 0) + props.depth) * COS30;
