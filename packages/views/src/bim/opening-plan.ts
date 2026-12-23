/**
 * Doors and windows in plan (M2.3, doc 08). The wall leaves the gap; the opening draws its
 * symbol in it:
 * - hinged door: the leaf, open at a right angle, and the quarter arc its edge sweeps;
 * - double door: two half leaves from both jambs; pivot: a leaf turning about its middle;
 * - sliding door or window: the leaves as thin lines side by side in the thickness;
 * - window: the two faces of the frame and the glass line between them.
 */
import {
  DOOR,
  WALL_OPENING,
  WINDOW,
  type DoorProps,
  type Element,
  type ElementId,
  type Vec2,
  type WindowProps,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation, PlanScope } from "../plan/plan-registry.ts";
import { levelWalls, wallPoint, type WallInfo } from "./wall-model.ts";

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
  style: "detail",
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
  return [line(f.source, pivot, tip), arc];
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
    out.push(line(f.source, wallPoint(f.info, a, offset), wallPoint(f.info, b, offset)));
  }
  return out;
};

const doorSymbol = (f: Frame, door: DoorProps): DrawingPrimitive[] => {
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

const windowSymbol = (f: Frame, window: WindowProps): DrawingPrimitive[] => {
  const { info } = f;
  const mid = (info.left - info.right) / 2;
  const faces = [info.left, -info.right, mid].map((offset) =>
    line(f.source, wallPoint(info, f.from, offset), wallPoint(info, f.to, offset)),
  );
  if (window.operation === "sliding")
    return [...faces.slice(0, 2), ...slidingLeaves(f, window.leaves)];
  if (window.operation === "casement") {
    const leaf = (f.to - f.from) / window.leaves;
    const swings = Array.from({ length: window.leaves }, (_, i) => {
      const hinge = i % 2 === 0 ? f.from + i * leaf : f.from + (i + 1) * leaf;
      const towards = i % 2 === 0 ? hinge + leaf : hinge - leaf;
      return swingLeaf(f, hinge, towards, leaf);
    });
    return [...faces, ...swings.flat()];
  }
  return faces;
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
    return [f.info.left, -f.info.right].map((offset) => ({
      kind: "line",
      source: f.source,
      a: wallPoint(f.info, f.from, offset),
      b: wallPoint(f.info, f.to, offset),
      style: "beyond",
    }));
  },
};
