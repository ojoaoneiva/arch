/**
 * Elevators in plan and 3D (M5C.9). Plan: the shaft walls cut (filled), the door gap in the
 * front wall with the landing door, and the car with its two diagonals, the usual symbol.
 * 3D: the shaft walls from the level up to the shaft's height, open at the door.
 *
 * Geometry note: the shaft has its own axes, x along `rotation` and y across; a point (u, v)
 * in those axes is position + u·x + v·y. The front is the side of the local -y.
 */
import { ELEVATOR, type Element, type ElevatorProps, type Vec2 } from "@grafita/core";
import { extrude, mergeMeshes } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { outline } from "../structure/structure-model.ts";

/** The car stands this far inside the shaft walls. */
const CAR_GAP = 60;

type Box = readonly [number, number, number, number];

const frame = (p: ElevatorProps) => {
  const c = Math.cos(p.rotation);
  const s = Math.sin(p.rotation);
  return (u: number, v: number): Vec2 => ({
    x: p.position.x + u * c - v * s,
    y: p.position.y + u * s + v * c,
  });
};

const ringOf = (p: ElevatorProps, [u0, v0, u1, v1]: Box): readonly Vec2[] => {
  const at = frame(p);
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
};

/** The four walls in local axes, the front one split by the door. */
const wallBoxes = (p: ElevatorProps): readonly Box[] => {
  const [w, d, t, door] = [p.width / 2, p.depth / 2, p.wall, p.doorWidth / 2];
  return [
    [-w - t, d, w + t, d + t],
    [-w - t, -d, -w, d],
    [w, -d, w + t, d],
    [-w - t, -d - t, -door, -d],
    [door, -d - t, w + t, -d],
  ];
};

const drawElevator = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as ElevatorProps;
  const source = element.id;
  const walls = wallBoxes(p).flatMap((box): DrawingPrimitive[] => {
    const ring = ringOf(p, box);
    return [
      { kind: "fill", source, ring, tone: "cut", style: "detail" },
      ...outline(source, ring, "detail"),
    ];
  });
  const [w, d] = [p.width / 2 - CAR_GAP, p.depth / 2 - CAR_GAP];
  const car = ringOf(p, [-w, -d, w, d]);
  const at = frame(p);
  const door = p.doorWidth / 2;
  return [
    ...walls,
    ...outline(source, car, "detail"),
    { kind: "line", source, a: car[0] as Vec2, b: car[2] as Vec2, style: "detail" },
    { kind: "line", source, a: car[1] as Vec2, b: car[3] as Vec2, style: "detail" },
    {
      kind: "line",
      source,
      a: at(-door, -p.depth / 2 - p.wall / 2),
      b: at(door, -p.depth / 2 - p.wall / 2),
      style: "opening",
    },
  ];
};

const elevatorSolids = (element: Element): readonly Solid[] => {
  const p = element.props as unknown as ElevatorProps;
  const full = wallBoxes(p).map((box) => extrude(ringOf(p, box), 0, p.height));
  const door = p.doorWidth / 2;
  const lintel = ringOf(p, [-door, -p.depth / 2 - p.wall, door, -p.depth / 2]);
  const head = p.doorHeight < p.height ? [extrude(lintel, p.doorHeight, p.height)] : [];
  return [{ source: element.id, mesh: mergeMeshes([...full, ...head]), material: "wall" }];
};

export const elevatorPlan: PlanRepresentation = { kind: ELEVATOR, draw: drawElevator };
export const ELEVATOR_SOLIDS: SolidRepresentation = { kind: ELEVATOR, solids: elevatorSolids };
