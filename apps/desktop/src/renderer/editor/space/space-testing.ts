/** Test-only helpers of the 3D editing: rays, hits and a room with walls 150 mm thick. */
import {
  addElements,
  DEFAULT_DOOR,
  DOOR,
  newElementId,
  ROOM,
  STANDARD_TYPES,
  vec2,
  WALL,
  type ElementId,
  type Element,
  type LevelId,
  type ModelSnapshot,
  type Vec3,
} from "@grafita/core";
import { vi } from "vitest";
import type { EditorSession } from "../editor-session.ts";
import { openEditor } from "../open-editor.ts";
import type { SpaceEvent } from "./space-types.ts";

const snapshot: ModelSnapshot = {
  version: 5,
  project: { id: "00000000-0000-4000-8000-000000000001", name: "Casa" },
  levels: [],
  layers: [],
  blocks: [],
  assets: [],
  types: STANDARD_TYPES.map((t) => ({ ...t })),
  elements: [],
  views: [],
  sheets: [],
};

interface Opened {
  readonly session: EditorSession;
  readonly onCommandError: ReturnType<typeof vi.fn>;
}

export const openSession = (from: ModelSnapshot = snapshot): Opened => {
  const onCommandError = vi.fn();
  const opened = openEditor(from, {
    groundLevelName: "Térreo",
    onCommandError,
    translate: (key) => key,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return { session: opened.value, onCommandError };
};

export const elementsOf = (session: EditorSession, kind: string): readonly Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === kind);

const press = (session: EditorSession, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};

/** A 6 × 4 m room: bottom wall first, a door in it, back in Selecionar. */
export const roomSession = (): Opened & Record<"wall" | "room" | "door", Element> => {
  const { session, onCommandError } = openSession();
  session.activateTool("wall");
  for (const [x, y] of [
    [0, 0],
    [6000, 0],
    [6000, 4000],
    [0, 4000],
    [0, 0],
  ] as const)
    press(session, x, y);
  session.escape();
  session.activateTool("room");
  press(session, 3000, 2000);
  session.escape();
  session.activateTool(undefined);
  const wall = elementsOf(session, WALL).find((w) => {
    const [start, end] = [w.props["start"], w.props["end"]] as { y: number }[];
    return start?.y === 0 && end?.y === 0;
  });
  const [room] = elementsOf(session, ROOM);
  if (wall === undefined || room === undefined) throw new Error("setup");
  const props = { ...DEFAULT_DOOR, hostId: wall.id, position: 2000 };
  const door = { id: newElementId(), kind: DOOR, levelId: wall.levelId, props } as Element;
  session.execute(addElements([door]));
  return { session, onCommandError, wall, room, door };
};

export const groupOfTwo = (
  session: EditorSession,
  element: Element,
  groupId: string,
): ElementId => {
  const id = newElementId();
  session.execute(
    addElements([{ ...element, id, groupId: groupId as NonNullable<Element["groupId"]> }]),
  );
  return id;
};

const UP: Vec3 = { x: 0, y: 0, z: 1 };

interface Aim {
  readonly from?: Vec3;
  readonly at: Vec3;
  readonly source?: ElementId | undefined;
  readonly level?: LevelId | undefined;
  readonly normal?: Vec3;
  readonly shift?: boolean;
  readonly alt?: boolean;
}

/** The pointer on `at`, seen from `from` (straight above when absent); a hit needs a source. */
export const pointing = ({ at, from, source, level, normal = UP, ...keys }: Aim): SpaceEvent => {
  const origin = from ?? { x: at.x, y: at.y, z: at.z + 10_000 };
  const d = { x: at.x - origin.x, y: at.y - origin.y, z: at.z - origin.z };
  const length = Math.hypot(d.x, d.y, d.z);
  return {
    ray: {
      origin,
      direction: { x: d.x / length, y: d.y / length, z: d.z / length },
      pixel: 1,
      spread: 0,
    },
    hit: source === undefined ? undefined : { source, level, point: at, normal },
    shift: keys.shift ?? false,
    alt: keys.alt ?? false,
  };
};
