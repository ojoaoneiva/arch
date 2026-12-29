/**
 * Doors and windows in plan (M2.3, doc 08). The wall leaves the gap; the opening draws its
 * symbol in it:
 * - hinged door: the leaf, open at a right angle, and the quarter arc its edge sweeps;
 * - double door: two half leaves from both jambs; pivot: a leaf turning about its middle;
 * - sliding door or window: the leaves as thin lines side by side in the thickness;
 * - window: the sill at both faces, the frame at both ends, the glass as two close lines and a
 *   mullion between leaves.
 * A configured window (M5B.17) draws each leaf as its own operation, a mullion between them.
 * Since M5B.8 the parts have their thickness (opening-parts.ts): white jambs, the leaf as a thin
 * rectangle; since M10.2 a door's gap has the floor's tone.
 */
import {
  DOOR,
  WALL_OPENING,
  WINDOW,
  type DoorProps,
  type Element,
  type ElementId,
  type Vec2,
  type WindowOperation,
  type WindowProps,
  windowPanels,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation, PlanScope } from "../plan/plan-registry.ts";
import { levelWalls, wallPoint, type WallInfo } from "./wall-model.ts";
import {
  box,
  DOOR_JAMB,
  gapFill,
  glazing,
  jambs,
  mullion,
  LEAF,
  middleOf,
  WINDOW_DEPTH,
  WINDOW_JAMB,
} from "./opening-parts.ts";

/** A sliding leaf's thickness in plan. */
const SLIDING_LEAF = 25;

type Opening = DoorProps | WindowProps;

interface Frame {
  readonly info: WallInfo;
  readonly from: number;
  readonly to: number;
  readonly source: ElementId;
  /** Offset of the face the leaves open towards (positive = left). */
  readonly face: number;
  /** +1 when the leaves open to the wall's left, -1 to its right. */
  readonly side: number;
}

const line = (source: ElementId, a: Vec2, b: Vec2): DrawingPrimitive => ({
  kind: "line",
  source,
  a,
  b,
  style: "opening",
});

const frameOf = (info: WallInfo, opening: Opening, source: ElementId): Frame => {
  const from = opening.position - opening.width / 2;
  const side = opening.side === "left" ? 1 : -1;
  return {
    info,
    from,
    to: from + opening.width,
    source,
    face: side > 0 ? info.left : -info.right,
    side,
  };
};

/** A leaf hinged at `hinge` along the axis, `width` long, closing towards `towards`. */
const swingLeaf = (f: Frame, hinge: number, towards: number, width: number): DrawingPrimitive[] => {
  const pivot = wallPoint(f.info, hinge, f.face);
  const tip = wallPoint(f.info, hinge, f.face + f.side * width);
  const leafAngle = Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
  const closed = wallPoint(f.info, hinge + Math.sign(towards - hinge) * width, f.face);
  const closedAngle = Math.atan2(closed.y - pivot.y, closed.x - pivot.x);
  const turn = Math.atan2(Math.sin(closedAngle - leafAngle), Math.cos(closedAngle - leafAngle));
  const arc: DrawingPrimitive = {
    kind: "arc",
    source: f.source,
    center: pivot,
    radius: width,
    startAngle: turn > 0 ? leafAngle : closedAngle,
    sweep: Math.abs(turn),
    style: "hatch",
  };
  const toward = Math.sign(towards - hinge) || 1;
  const leaf = box(f, [hinge, hinge + toward * LEAF], [f.face, f.face + f.side * width]);
  return [...leaf, arc];
};

const slidingLeaves = (f: Frame, leaves: number): DrawingPrimitive[] => {
  const width = (f.to - f.from) / leaves;
  const out: DrawingPrimitive[] = [];
  for (let i = 0; i < leaves; i += 1) {
    const offset =
      (i % 2 === 0 ? 0.25 : -0.25) * (f.info.left + f.info.right) +
      (f.info.left - f.info.right) / 2;
    const a = f.from + i * width - (i > 0 ? width * 0.05 : 0);
    const b = f.from + (i + 1) * width + (i < leaves - 1 ? width * 0.05 : 0);
    out.push(...box(f, [a, b], [offset - SLIDING_LEAF / 2, offset + SLIDING_LEAF / 2]));
  }
  return out;
};

const doorSymbol = (f: Frame, door: DoorProps): DrawingPrimitive[] =>
  door.operation === "opening"
    ? [gapFill(f, "room")]
    : [gapFill(f, "room"), ...jambs(f, DOOR_JAMB), ...doorLeaves(f, door)];

const doorLeaves = (f: Frame, door: DoorProps): DrawingPrimitive[] => {
  const width = f.to - f.from;
  const [hinge, other] = door.hinge === "start" ? [f.from, f.to] : [f.to, f.from];
  switch (door.operation) {
    case "double":
      return [...swingLeaf(f, f.from, f.to, width / 2), ...swingLeaf(f, f.to, f.from, width / 2)];
    case "sliding":
      return slidingLeaves(f, 2);
    case "pivot":
      return swingLeaf(f, (f.from + f.to) / 2, other, width / 2);
    case "opening":
      return [];
    case "single":
      return swingLeaf(f, hinge, other, width);
  }
};

/** A run of leaves drawn together: consecutive sliding leaves share their tracks. */
interface Group {
  readonly operation: WindowOperation;
  readonly from: number;
  readonly to: number;
  readonly count: number;
}

const groupsOf = (f: Frame, window: WindowProps): Group[] => {
  const out: Group[] = [];
  for (const span of windowPanels(window)) {
    const [from, to] = [f.from + span.from, f.from + span.to];
    const last = out.at(-1);
    if (last?.operation === "sliding" && span.operation === "sliding")
      out[out.length - 1] = { ...last, to, count: last.count + 1 };
    else out.push({ operation: span.operation, from, to, count: 1 });
  }
  return out;
};

/** One group's leaves; a casement alternates its hinge from one leaf to the next. */
const groupParts = (f: Frame, g: Group, index: number): DrawingPrimitive[] => {
  const sub = { ...f, from: g.from, to: g.to };
  if (g.operation === "sliding") return slidingLeaves(sub, g.count);
  if (g.operation !== "casement") return glazing(sub, []);
  const [hinge, towards] = index % 2 === 0 ? [g.from, g.to] : [g.to, g.from];
  return [...glazing(sub, []), ...swingLeaf(sub, hinge, towards, g.to - g.from)];
};

const windowSymbol = (f: Frame, window: WindowProps): DrawingPrimitive[] => {
  const { info } = f;
  const mid = middleOf(info);
  // The sill under the cut, at both faces; the frame at both ends and between the groups.
  const sill = [info.left, -info.right].map((offset) =>
    line(f.source, wallPoint(info, f.from, offset), wallPoint(info, f.to, offset)),
  );
  const frame = jambs(f, WINDOW_JAMB, [mid - WINDOW_DEPTH / 2, mid + WINDOW_DEPTH / 2]);
  const groups = groupsOf(f, window);
  const mullions = groups.slice(1).flatMap((g) => mullion(f, g.from));
  const leaves = groups.flatMap((g, i) => groupParts(f, g, i));
  return [gapFill(f, "paper"), ...sill, ...frame, ...leaves, ...mullions];
};

const hostFrame = (element: Element, scope: PlanScope): Frame | undefined => {
  const opening = element.props as unknown as Opening;
  const info = levelWalls(scope.model, element.levelId).get(opening.hostId);
  return info === undefined ? undefined : frameOf(info, opening, element.id);
};

export const doorPlan: PlanRepresentation = {
  kind: DOOR,
  draw: (element, scope) => {
    const frame = hostFrame(element, scope);
    return frame === undefined ? [] : doorSymbol(frame, element.props as unknown as DoorProps);
  },
};

export const windowPlan: PlanRepresentation = {
  kind: WINDOW,
  draw: (element, scope) => {
    const frame = hostFrame(element, scope);
    return frame === undefined ? [] : windowSymbol(frame, element.props as unknown as WindowProps);
  },
};

/** A vão (M5.2): the gap, with its head seen from below as two dashed lines across it. */
export const wallOpeningPlan: PlanRepresentation = {
  kind: WALL_OPENING,
  draw: (element, scope) => {
    const f = hostFrame(element, scope);
    if (f === undefined) return [];
    const head = [f.info.left, -f.info.right].map((offset): DrawingPrimitive => ({
      kind: "line",
      source: f.source,
      a: wallPoint(f.info, f.from, offset),
      b: wallPoint(f.info, f.to, offset),
      style: "beyond",
    }));
    return [gapFill(f, "room"), ...head];
  },
};
