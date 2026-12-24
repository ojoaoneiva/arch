/**
 * Elevators in plan and 3D (M5C.9). Plan: the shaft walls cut (filled), the door gap in the
 * front wall, and the car as the design's reference plan draws it (M5C.12): a double outline,
 * the counterweight bar at the back, the landing door's sill and panels, the button panel.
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

/** The car's outline stands off the shaft's sides, and further off its back (counterweight). */
const CAR = { side: 130, front: 125, back: 290, double: 45 } as const;

/** The car (double outline), the counterweight bar, the landing door panels and the button. */
const carLines = (p: ElevatorProps, source: Element["id"]): DrawingPrimitive[] => {
  const [w, d] = [p.width / 2, p.depth / 2];
  const rect = (b: Box): DrawingPrimitive[] => outline(source, ringOf(p, b), "detail");
  const car: Box = [-w + CAR.side, -d + CAR.front, w - CAR.side, d - CAR.back];
  const inner: Box = [car[0] + CAR.double, car[1] + CAR.double, car[2] - CAR.double, car[3]];
  const weight: Box = [-w * 0.53, d - 220, w * 0.53, d - 100];
  const sill: Box = [-w + 85, -d + 30, w - 65, -d + 170];
  const leaf = (u0: number, u1: number): Box => [u0, -d + 125, u1, -d + 170];
  const at = frame(p);
  return [
    ...rect(car),
    ...rect(inner),
    ...rect(weight),
    ...rect(sill),
    { kind: "line", source, a: at(sill[0], -d + 100), b: at(sill[2], -d + 100), style: "detail" },
    ...rect(leaf(-w + 85, -w + 400)),
    ...rect(leaf(w - 380, w - 65)),
    ...rect([w - CAR.side, -150, w - CAR.side + 60, 0]),
  ];
};

const drawElevator = (element: Element): readonly DrawingPrimitive[] => {
  const p = element.props as unknown as ElevatorProps;
  const source = element.id;
  if (p.ownWalls === false) return carLines(p, source);
  const walls = wallBoxes(p).flatMap((box): DrawingPrimitive[] => {
    const ring = ringOf(p, box);
    return [
      { kind: "fill", source, ring, tone: "cut", style: "detail" },
      ...outline(source, ring, "detail"),
    ];
  });
  return [...walls, ...carLines(p, source)];
};

const elevatorSolids = (element: Element): readonly Solid[] => {
  const p = element.props as unknown as ElevatorProps;
  if (p.ownWalls === false) return [];
  const full = wallBoxes(p).map((box) => extrude(ringOf(p, box), 0, p.height));
  const door = p.doorWidth / 2;
  const lintel = ringOf(p, [-door, -p.depth / 2 - p.wall, door, -p.depth / 2]);
  const head = p.doorHeight < p.height ? [extrude(lintel, p.doorHeight, p.height)] : [];
  return [{ source: element.id, mesh: mergeMeshes([...full, ...head]), material: "wall" }];
};

export const elevatorPlan: PlanRepresentation = { kind: ELEVATOR, draw: drawElevator };
export const ELEVATOR_SOLIDS: SolidRepresentation = { kind: ELEVATOR, solids: elevatorSolids };
