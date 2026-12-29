/**
 * Which face the paint bucket covers (M10.11 to M10.13, ADR-069), from what the ray met: a wall
 * seen from a room paints that room's exception for the wall, seen from outside the wall's own
 * side; a floor or ceiling paints its room; a slab, a column, a piece of furniture or a window
 * takes the material whole.
 *
 * Geometry note: the face's normal tells the side of the wall. The wall's left is the direction
 * (−dir.y, dir.x); a normal along it is the left face, against it the right one.
 */
import {
  FINISHED_KINDS,
  ROOM,
  seriesSource,
  setElementProps,
  TERRAIN,
  WALL,
  type Command,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type RoomProps,
  type Vec2,
  type WallProps,
} from "@grafita/core";
import { area, insidePolygon } from "@grafita/geometry";
import type { Hit3d } from "@grafita/render3d";
import { levelRoomFaces, roomRegion, roomWallMaterial, wallInfo } from "@grafita/views";

export interface PaintTarget {
  /** Tells one surface from another, so the preview is rebuilt only when it changes. */
  readonly key: string;
  /** The material there now. */
  readonly current: string | undefined;
  readonly paint: (material: string) => Command;
}

/** A face looks up or down when its normal leans more than 45° from the horizontal. */
const LYING = Math.SQRT1_2;

/** The smallest room of a level whose region holds the point. */
export const roomAtPoint = (model: Model, levelId: LevelId, point: Vec2): Element | undefined => {
  let best: { readonly room: Element; readonly size: number } | undefined;
  for (const e of model.elements.values()) {
    if (e.kind !== ROOM || e.levelId !== levelId) continue;
    const region = roomRegion(model, e);
    if (region === undefined || !insidePolygon(region, point)) continue;
    const size = Math.abs(area(region));
    if (best === undefined || size < best.size) best = { room: e, size };
  }
  return best?.room;
};

const propTarget = (element: Element, key: string): PaintTarget => ({
  key: `${element.id}:${key}`,
  current: element.props[key] as string | undefined,
  paint: (material) => setElementProps(element.id, { ...element.props, [key]: material }),
});

const roomWallTarget = (room: Element, wall: ElementId): PaintTarget => ({
  key: `${room.id}:${wall}`,
  current: roomWallMaterial(room, wall),
  paint: (material) => {
    const { wallMaterials } = room.props as unknown as RoomProps;
    const next = { ...room.props, wallMaterials: { ...wallMaterials, [wall]: material } };
    return setElementProps(room.id, next);
  },
});

/** Shift: every wall of the room, dropping the exceptions. */
const allWallsTarget = (room: Element): PaintTarget => ({
  key: `${room.id}:walls`,
  current: (room.props as unknown as RoomProps).wallMaterial,
  paint: (material) =>
    setElementProps(room.id, { ...room.props, wallMaterial: material, wallMaterials: undefined }),
});

type Faces = ReturnType<typeof levelRoomFaces>;
const known = new WeakMap<Model, Map<LevelId, Faces>>();

/** The rooms' faces of a level, found once per model: the preview asks on every move. */
const facesOf = (model: Model, levelId: LevelId): Faces => {
  const levels = known.get(model) ?? new Map<LevelId, Faces>();
  known.set(model, levels);
  const faces = levels.get(levelId) ?? levelRoomFaces(model, levelId);
  levels.set(levelId, faces);
  return faces;
};

const wallTarget = (
  model: Model,
  element: Element,
  hit: Hit3d,
  all: boolean,
): PaintTarget | undefined => {
  const wall = wallInfo(model, element);
  if (wall === undefined || Math.abs(hit.normal.z) > LYING) return undefined;
  const facing = hit.normal.y * wall.dir.x - hit.normal.x * wall.dir.y;
  // The wall's ends face along it: nothing to tell the side by.
  if (Math.abs(facing) < LYING) return undefined;
  const side = facing > 0 ? "left" : "right";
  const { start } = element.props as unknown as WallProps;
  const along = (hit.point.x - start.x) * wall.dir.x + (hit.point.y - start.y) * wall.dir.y;
  for (const [id, faces] of facesOf(model, element.levelId)) {
    const seen = faces.some(
      (f) =>
        f.wall.element.id === element.id && f.side === side && along >= f.from && along <= f.to,
    );
    const room = model.elements.get(id);
    if (!seen || room === undefined) continue;
    return all ? allWallsTarget(room) : roomWallTarget(room, element.id);
  }
  return propTarget(element, side === "left" ? "leftMaterial" : "rightMaterial");
};

/** The level right under `levelId`, as the one its elements are kept on. */
const levelBelow = (model: Model, levelId: LevelId): LevelId | undefined => {
  const height = model.levels.get(levelId)?.elevation ?? 0;
  const below = [...model.levels.values()].filter((l) => l.elevation < height);
  const top = below.sort((a, b) => b.elevation - a.elevation)[0];
  return top === undefined ? undefined : seriesSource(model, top.id);
};

/** The room whose floor or ceiling a lying face is. */
const lyingTarget = (model: Model, element: Element, hit: Hit3d): PaintTarget | undefined => {
  if (Math.abs(hit.normal.z) <= LYING) return undefined;
  const up = hit.normal.z > 0;
  const under = element.kind === "slab" && !up;
  const level = under ? levelBelow(model, hit.level ?? element.levelId) : element.levelId;
  const room = level === undefined ? undefined : roomAtPoint(model, level, hit.point);
  return room === undefined
    ? undefined
    : propTarget(room, up ? "floorMaterial" : "ceilingMaterial");
};

const LYING_KINDS: ReadonlySet<string> = new Set([ROOM, "slab", "floor", "ceiling"]);

/** What a click with the bucket paints there; undefined where no material goes. */
export const paintTarget = (model: Model, hit: Hit3d, all: boolean): PaintTarget | undefined => {
  const element = model.elements.get(hit.source);
  if (element === undefined) return undefined;
  if (element.kind === WALL) return wallTarget(model, element, hit, all);
  if (element.kind === TERRAIN) return propTarget(element, "cover");
  const lying = LYING_KINDS.has(element.kind) ? lyingTarget(model, element, hit) : undefined;
  if (lying !== undefined) return lying;
  return FINISHED_KINDS.has(element.kind) ? propTarget(element, "finish") : undefined;
};
