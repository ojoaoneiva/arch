/**
 * The modify tools in the 3D view (M10.7, M10.8): the ray becomes a point of the plan at the
 * height of the base point, so the tools, their snaps and their commands are the plan's own.
 * The arrow keys lock the move to an axis, as in SketchUp; locked to Z the move is a lift, a
 * change of the elements' own height, which only this file knows how to do.
 */
import { copyElements, IDENTITY, liftElements, transaction, type Command } from "@grafita/core";
import type { ElementId, LevelId, Vec2, Vec3 } from "@grafita/core";
import { pixelAt } from "@grafita/render3d";
import { parseTyped } from "../typed-input.ts";
import { NO_PREVIEW } from "../tools/tool.ts";
import { closedFloor } from "./blocks.ts";
import { alongAxis, onPlane } from "./ray-geometry.ts";
import { SPACE_HINTS, workLevel, type SpaceParts } from "./space-parts.ts";
import { createPlaces, levelHeight } from "./space-place.ts";
import type { Axis, SpaceEvent } from "./space-types.ts";

/** Tools that change elements already there; the others draw and stay on the plan. */
const MODIFY_TOOLS: ReadonlySet<string> = new Set([
  "move",
  "copy",
  "rotate",
  "scale",
  "mirror",
  "array",
]);
/** What works with the pointer on the 3D view, whatever the plan beside it shows. */
export const SPATIAL_TOOLS: ReadonlySet<string> = new Set([...MODIFY_TOOLS, "materials"]);
/** Tools whose points a lock may hold to an axis; only the first two may leave the plane. */
const LOCKED_TOOLS: ReadonlySet<string> = new Set(["move", "copy", "array"]);
const LIFTED_TOOLS: ReadonlySet<string> = new Set(["move", "copy"]);

/** How near a point of the plan snaps, in screen pixels. */
const SNAP_PIXELS = 8;
/** A lift has nothing to snap to: it goes in centimetres. */
const LIFT_STEP = 10;

const AXES: Readonly<Record<Axis, Vec3>> = {
  x: { x: 1, y: 0, z: 0 },
  y: { x: 0, y: 1, z: 0 },
  z: { x: 0, y: 0, z: 1 },
};

const NOTHING = { ghost: undefined, guide: undefined, readout: undefined };

interface Travel {
  /** Height of the plane the points lie on. */
  readonly z: number;
  readonly level: LevelId;
  readonly axis: Axis | undefined;
  /** How far the last pointer lifted, along Z. */
  readonly dz: number;
}

interface Aim {
  readonly point: Vec2;
  readonly dz: number;
}

export interface SpaceMove {
  readonly active: () => boolean;
  /** The first point is given and the tool waits for the next. */
  readonly travelling: () => boolean;
  readonly move: (event: SpaceEvent) => void;
  readonly click: (event: SpaceEvent) => void;
  readonly lock: (axis: Axis, last: SpaceEvent) => boolean;
  readonly typed: (text: string) => boolean;
  /** Forgets the travel once the tool has. */
  readonly settle: () => void;
}

/** One gesture's state: it lives as long as the session and is replaced field by field. */
interface MoveState extends SpaceParts {
  readonly places: ReturnType<typeof createPlaces>;
  travel: Travel | undefined;
}

const toolId = ({ store }: SpaceParts): string => store.get().toolId ?? "";

const baseOf = ({ store }: MoveState, { z }: Travel): Vec3 | undefined => {
  const { anchor } = store.get().step;
  return anchor === undefined ? undefined : { ...anchor, z };
};

const snapped = ({ snap }: MoveState, event: SpaceEvent, raw: Vec3): Vec2 =>
  snap({ x: raw.x, y: raw.y }, SNAP_PIXELS * pixelAt(event.ray, raw));

const lockedAim = (s: MoveState, event: SpaceEvent, from: Vec3, name: Axis): Aim | undefined => {
  const axis = AXES[name];
  const t = alongAxis(event.ray, from, axis);
  if (t === undefined) return undefined;
  if (name === "z") return { point: from, dz: Math.round(t / LIFT_STEP) * LIFT_STEP };
  const near = snapped(s, event, { x: from.x + axis.x * t, y: from.y + axis.y * t, z: from.z });
  // A snap beside the axis gives its distance along it (SketchUp's inference).
  const along = (near.x - from.x) * axis.x + (near.y - from.y) * axis.y;
  return { point: { x: from.x + axis.x * along, y: from.y + axis.y * along }, dz: 0 };
};

const aimOf = (s: MoveState, event: SpaceEvent, now: Travel): Aim | undefined => {
  const from = baseOf(s, now);
  if (from === undefined) return undefined;
  if (now.axis !== undefined) return lockedAim(s, event, from, now.axis);
  const raw = onPlane(event.ray, now.z);
  return raw === undefined ? undefined : { point: snapped(s, event, { ...raw, z: now.z }), dz: 0 };
};

const liftOf = (s: MoveState, dz: number): Command => {
  const ids = [...s.store.get().selection];
  if (toolId(s) === "move") return liftElements(ids, dz);
  const copied = copyElements(ids, [IDENTITY]);
  return transaction("element.copy-lifted", [copied.command, liftElements(copied.copies, dz)]);
};

/** The lift is the tool's last click: it starts over. */
const commitLift = (s: MoveState, dz: number): void => {
  const command = dz === 0 ? {} : { command: liftOf(s, dz) };
  s.driver.apply({ ...s.store.get().tool.start(s.driver.context()), ...command });
};

const showTravel = (s: MoveState, now: Travel, { point, dz }: Aim): void => {
  const from = baseOf(s, now);
  if (from === undefined) return;
  const command = now.axis === "z" ? liftOf(s, dz) : s.store.get().step.ghost?.();
  const { level } = s.store.get().space.blocks;
  s.show({
    ghost: command === undefined ? undefined : { command, level, paint: false },
    guide: { a: from, b: { ...point, z: now.z + dz }, axis: now.axis },
    readout: s.setup.format.length(Math.hypot(point.x - from.x, point.y - from.y, dz)),
  });
};

const travelTo = (s: MoveState, event: SpaceEvent, now: Travel): void => {
  const { store, driver } = s;
  store.set({ place: s.places(now.level, store.get()) });
  const target = aimOf(s, event, now);
  if (target === undefined) return;
  Object.assign(s, { travel: { ...now, dz: target.dz } });
  if (now.axis === "z") driver.apply({ ...store.get().step, preview: NO_PREVIEW });
  else driver.apply(store.get().tool.pointerMove(driver.context(), target.point));
  showTravel(s, now, target);
  if (LIFTED_TOOLS.has(toolId(s))) s.hint(SPACE_HINTS.move);
  driver.publish();
};

/** The element under the first click, unless it is inside a block not entered. */
const pickedBy = (s: MoveState, { hit }: SpaceEvent): ElementId | undefined => {
  if (hit === undefined) return undefined;
  const closed = closedFloor(s.setup.document.model(), s.store.get().space.blocks, hit);
  return closed === undefined ? hit.source : undefined;
};

/** The first point: on the face hit, or on the level's floor over empty space. */
const firstPoint = (s: MoveState, { hit, ray }: SpaceEvent, level: LevelId): Vec3 | undefined => {
  if (hit !== undefined) return hit.point;
  const z = levelHeight(s.setup.document.model(), level, s.scene().explode);
  const at = onPlane(ray, z);
  return at === undefined ? undefined : { ...at, z };
};

const begin = (s: MoveState, event: SpaceEvent): void => {
  const { store, driver } = s;
  const id = pickedBy(s, event);
  const nothing = store.get().selection.size === 0;
  if (nothing && id === undefined) {
    s.hint(event.hit === undefined ? SPACE_HINTS.nothing : SPACE_HINTS.enter);
    driver.publish();
    return;
  }
  const level = event.hit?.level ?? workLevel(s);
  const raw = firstPoint(s, event, level);
  if (raw === undefined) return;
  store.set({ place: { ...s.places(level, store.get()), under: id }, additive: event.shift });
  // Turning picks by itself what it turns, and around which centre.
  if (nothing && id !== undefined && toolId(s) !== "rotate")
    driver.apply({ ...store.get().step, selection: new Set([id]) });
  Object.assign(s, { travel: { z: raw.z, level, axis: undefined, dz: 0 } });
  driver.apply(store.get().tool.pointerDown(driver.context(), snapped(s, event, raw)));
};

const commit = (s: MoveState, event: SpaceEvent, now: Travel): void => {
  const { store, driver } = s;
  store.set({ place: s.places(now.level, store.get()) });
  const target = aimOf(s, event, now);
  if (target === undefined) return;
  s.show(NOTHING);
  if (now.axis === "z") commitLift(s, target.dz);
  else driver.apply(store.get().tool.pointerDown(driver.context(), target.point));
};

/** The travel while the tool waits for its next point. */
const running = (s: MoveState): Travel | undefined =>
  s.store.get().step.anchor === undefined ? undefined : s.travel;

const lockTo = (s: MoveState, axis: Axis, last: SpaceEvent): boolean => {
  const now = running(s);
  if (now === undefined || !LOCKED_TOOLS.has(toolId(s))) return false;
  if (axis === "z" && !LIFTED_TOOLS.has(toolId(s))) return true;
  travelTo(s, last, { ...now, axis: now.axis === axis ? undefined : axis, dz: 0 });
  return true;
};

const typedLift = (s: MoveState, text: string): boolean => {
  const now = running(s);
  const value = parseTyped(text);
  if (now?.axis !== "z" || value?.kind !== "number") return false;
  // As on the plan, a bare number follows the pointer; a sign says which way by itself.
  const signed = /^\s*[-+]/.test(text);
  commitLift(s, !signed && now.dz < 0 ? -value.value : value.value);
  return true;
};

export const createSpaceMove = (parts: SpaceParts): SpaceMove => {
  const s: MoveState = { ...parts, places: createPlaces(parts.setup), travel: undefined };
  return {
    active: () => MODIFY_TOOLS.has(toolId(s)),
    travelling: () => running(s) !== undefined,
    settle: () => {
      if (s.travel === undefined || running(s) !== undefined) return;
      Object.assign(s, { travel: undefined });
      s.show(NOTHING);
    },
    move: (event) => {
      const now = running(s);
      if (now !== undefined) travelTo(s, event, now);
    },
    click: (event) => {
      const now = running(s);
      if (now === undefined) begin(s, event);
      else commit(s, event, now);
    },
    lock: (axis, last) => lockTo(s, axis, last),
    typed: (text) => typedLift(s, text),
  };
};
