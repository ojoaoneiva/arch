/**
 * How much of each library material the project takes (M5B.21, M10.12), in m²: a room's floor and
 * ceiling by its area, each wall face by its length times the room's ceiling height, the wall's
 * own sides by what no room paints, slabs, floors and ceilings by their boundary. Openings are
 * not deducted, as in Quantitativos.
 */
import {
  DEFAULT_WALL_HEIGHT,
  type Element,
  type Model,
  type RoomProps,
  type SurfaceProps,
  type WallProps,
} from "@grafita/core";
import { area } from "@grafita/geometry";
import { roomRegion } from "../bim/room-region.ts";
import { levelRoomFaces, paintedByRooms, roomWallMaterial, wallSides } from "../bim/wall-faces.ts";
import { wallInfo } from "../bim/wall-model.ts";
import { subtract } from "../bim/wall-plan.ts";

type Add = (
  surface: "floor" | "wall" | "ceiling",
  material: string | undefined,
  mm2: number,
) => void;

const roomAreas = (model: Model, room: Element, add: Add): void => {
  const p = room.props as unknown as RoomProps;
  const region = roomRegion(model, room);
  if (region === undefined) return;
  add("floor", p.floorMaterial, area(region));
  add("ceiling", p.ceilingMaterial, area(region));
  const height = p.ceilingHeight ?? DEFAULT_WALL_HEIGHT;
  for (const f of levelRoomFaces(model, room.levelId).get(room.id) ?? [])
    add("wall", roomWallMaterial(room, f.wall.element.id), (f.to - f.from) * height);
};

const wallAreas = (model: Model, element: Element, add: Add): void => {
  const p = element.props as unknown as WallProps;
  const wall = wallInfo(model, element);
  if (wall === undefined || (p.leftMaterial ?? p.rightMaterial) === undefined) return;
  for (const face of wallSides(wall)) {
    const material = face.side === "left" ? p.leftMaterial : p.rightMaterial;
    for (const part of subtract(face, paintedByRooms(model, wall, face.side)))
      add("wall", material, (part.to - part.from) * p.height);
  }
};

const surfaceAreas = (element: Element, add: Add): void => {
  const p = element.props as unknown as SurfaceProps;
  add(element.kind === "ceiling" ? "ceiling" : "floor", p.finish, area(p.boundary));
};

const AREAS: Readonly<Record<string, (model: Model, element: Element, add: Add) => void>> = {
  room: roomAreas,
  wall: wallAreas,
  slab: (_model, element, add) => {
    surfaceAreas(element, add);
  },
  floor: (_model, element, add) => {
    surfaceAreas(element, add);
  },
  ceiling: (_model, element, add) => {
    surfaceAreas(element, add);
  },
};

/** Square metres by `<surface>:<material id>`. */
export const paintedAreas = (model: Model): ReadonlyMap<string, number> => {
  const totals = new Map<string, number>();
  const add: Add = (surface, material, mm2) => {
    if (material === undefined) return;
    const key = `${surface}:${material}`;
    totals.set(key, (totals.get(key) ?? 0) + mm2 / 1e6);
  };
  for (const element of model.elements.values()) AREAS[element.kind]?.(model, element, add);
  return totals;
};
