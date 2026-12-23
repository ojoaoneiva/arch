import {
  CEILING,
  DOOR,
  FLOOR,
  FURNITURE,
  ROOM,
  SLAB,
  STANDARD_TYPES,
  vec2,
  WALL,
  WALL_TYPE_DRYWALL_10,
  WINDOW,
  type CommandError,
  type Element,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { FURNITURE_HINTS } from "../tools/bim/furniture-tool.ts";
import { OPENING_HINTS } from "../tools/bim/opening-tool.ts";
import { ROOM_HINTS } from "../tools/bim/room-tool.ts";
import { SURFACE_HINTS } from "../tools/bim/surface-tool.ts";
import { WALL_HINTS } from "../tools/bim/wall-tool.ts";
import { newLevelCommand } from "./levels.ts";
import { phasesOf } from "./phase-filter.ts";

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

const open = (onCommandError = vi.fn<(e: CommandError) => void>()) => {
  const opened = openEditor(snapshot, { groundLevelName: "Térreo", onCommandError });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

type Session = ReturnType<typeof open>;

const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};

const ofKind = (session: Session, kind: string): Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === kind);

/** A 5 × 4 m room of four walls. */
const drawRoom = (session: Session): void => {
  session.activateTool("wall");
  expect(session.state().hintKey).toBe(WALL_HINTS.start);
  click(session, 0, 0);
  expect(session.state().scene.preview).toHaveLength(0);
  session.pointerMove(vec2(2500, 0), 1);
  expect(session.state().scene.preview.length).toBeGreaterThanOrEqual(2);
  for (const [x, y] of [
    [5000, 0],
    [5000, 4000],
    [0, 4000],
    [0, 0],
  ] as const) {
    click(session, x, y);
  }
  session.escape();
};

describe("building tools in the editor", () => {
  it("draws walls, a door, a window and a room that fills its walls", () => {
    const session = open();
    drawRoom(session);
    expect(ofKind(session, WALL)).toHaveLength(4);

    session.activateTool("door");
    expect(session.state().hintKey).toBe(OPENING_HINTS.place);
    click(session, 9000, 9000);
    expect(session.state().hintKey).toBe(OPENING_HINTS.noWall);
    session.pointerMove(vec2(2500, 0), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 2500, 0);
    expect(session.state().hintKey).toBe(OPENING_HINTS.side);
    session.pointerMove(vec2(2000, 400), 1);
    click(session, 2000, 400);
    expect(ofKind(session, DOOR)[0]?.props).toMatchObject({ side: "left", hinge: "start" });

    session.activateTool("window");
    click(session, 5000, 2000);
    click(session, 5600, 2500);
    expect(ofKind(session, WINDOW)[0]?.props).toMatchObject({ side: "right", hinge: "end" });

    session.activateTool("room");
    expect(session.state().hintKey).toBe(ROOM_HINTS.place);
    click(session, 9000, 9000);
    expect(session.state().hintKey).toBe(ROOM_HINTS.open);
    click(session, 2500, 2000);
    expect(ofKind(session, ROOM)[0]?.props["name"]).toBe("1");
  });

  it("makes a floor from a room with one click and Enter, and slabs from corners", () => {
    const session = open();
    drawRoom(session);
    session.activateTool("floor");
    expect(session.state().hintKey).toBe(SURFACE_HINTS.start);
    click(session, 2500, 2000);
    expect(session.state().hintKey).toBe(SURFACE_HINTS.next);
    expect(session.finish()).toBe(true);
    expect(ofKind(session, FLOOR)).toHaveLength(1);

    session.activateTool("slab");
    click(session, 10000, 0);
    session.pointerMove(vec2(11000, 0), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 11000, 0);
    click(session, 11000, 1000);
    click(session, 10000, 0);
    expect(ofKind(session, SLAB)).toHaveLength(1);

    session.activateTool("ceiling");
    click(session, 20000, 0);
    expect(session.finish()).toBe(true);
    expect(ofKind(session, CEILING)).toHaveLength(0);
  });

  it("places furniture facing the second click", () => {
    const session = open();
    session.setDefaults({ family: "bed" });
    session.activateTool("furniture");
    expect(session.state().hintKey).toBe(FURNITURE_HINTS.place);
    session.pointerMove(vec2(0, 0), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 0, 0);
    expect(session.state().hintKey).toBe(FURNITURE_HINTS.turn);
    session.pointerMove(vec2(0, 1000), 1);
    click(session, 0, 1000);
    const [bed] = ofKind(session, FURNITURE);
    expect(bed?.props).toMatchObject({ family: "bed", rotation: 0 });
    click(session, 500, 500);
    expect(session.finish()).toBe(true);
    expect(session.state().hintKey).toBe(FURNITURE_HINTS.place);
  });

  it("uses the wall defaults and deletes hosted openings with their wall", () => {
    const session = open();
    session.setDefaults({ wallTypeId: WALL_TYPE_DRYWALL_10, wallAlignment: "left" });
    drawRoom(session);
    expect(ofKind(session, WALL)[0]?.props).toMatchObject({
      typeId: WALL_TYPE_DRYWALL_10,
      alignment: "left",
    });
    session.activateTool("door");
    click(session, 2500, 0);
    click(session, 2500, 300);
    const [wall] = ofKind(session, WALL);
    session.select([wall?.id ?? ""] as never);
    expect(session.state().selection.size).toBe(1);
    session.deleteSelection();
    expect(ofKind(session, DOOR)).toHaveLength(0);
    expect(ofKind(session, WALL)).toHaveLength(3);
    session.undo();
    expect(ofKind(session, DOOR)).toHaveLength(1);
  });

  it("moves between levels and filters phases", () => {
    const session = open();
    drawRoom(session);
    const ground = session.levelId;
    const { command, level } = newLevelCommand(session.document.model(), String);
    expect(session.execute(command)).toBe(true);
    session.setLevel(level.id);
    expect(session.state().levelId).toBe(level.id);
    expect(session.state().scene.primitives).toHaveLength(0);
    session.setLevel("missing" as never);
    expect(session.levelId).toBe(level.id);
    session.setLevel(ground);
    const drawn = session.state().scene.primitives.length;
    expect(drawn).toBeGreaterThan(0);
    session.setPhases(phasesOf("demolition"));
    expect(session.state().phases).toEqual(new Set(["existing", "demolished"]));
    expect(session.state().scene.primitives).toHaveLength(0);
    session.setPhases(undefined);
    expect(session.state().scene.primitives).toHaveLength(drawn);
  });
});
