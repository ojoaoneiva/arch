import {
  ROOM,
  setElementProps,
  STANDARD_TYPES,
  vec2,
  type ModelSnapshot,
  type RoomProps,
} from "@grafita/core";
import { SELECTED_SOURCE } from "@grafita/render2d";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { FLOOR_HINTS } from "./floor-editor.ts";
import { SELECT_HINT } from "./select-tool.ts";
import { WALL_GRIP_HINTS } from "./wall-grips.ts";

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

const open = () => {
  const opened = openEditor(snapshot, {
    groundLevelName: "Térreo",
    onCommandError: vi.fn(),
    translate: (key) => key,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};
type Session = ReturnType<typeof open>;

const TOLERANCE = 20;
const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), TOLERANCE);
  session.pointerDown(vec2(x, y), TOLERANCE);
  session.pointerUp(vec2(x, y), TOLERANCE);
};
const kindOf = (session: Session, kind: string) =>
  [...session.document.model().elements.values()].find((e) => e.kind === kind);

/** A 6 × 4 m box with one room, back in Selecionar with nothing selected. */
const box = (): Session => {
  const session = open();
  session.activateTool("wall");
  for (const [x, y] of [
    [0, 0],
    [6000, 0],
    [6000, 4000],
    [0, 4000],
    [0, 0],
  ] as const)
    click(session, x, y);
  session.escape();
  session.activateTool("room");
  click(session, 1500, 2000);
  session.activateTool("select");
  session.select([]);
  return session;
};

const roomOf = (session: Session) => {
  const room = kindOf(session, ROOM);
  if (room === undefined) throw new Error("no room");
  return room;
};
const previews = (session: Session) => session.state().scene.preview;

describe("Selecionar at rest (M10.1)", () => {
  it("draws no guide and no snap mark while the cursor crosses the plan", () => {
    const session = box();
    for (const [x, y] of [
      [3000, 5],
      [3000, 2000],
      [8000, 4000],
      [6000, 9000],
    ] as const) {
      session.pointerMove(vec2(x, y), TOLERANCE);
      expect(previews(session).filter((p) => p.style === "guide")).toHaveLength(0);
      expect(session.state().snapKind).toBeUndefined();
    }
  });

  it("snaps again while a wall end is being dragged", () => {
    const session = box();
    click(session, 3000, 0);
    click(session, 0, 0);
    expect(session.state().hintKey).toBe(WALL_GRIP_HINTS.stretch);
    session.pointerMove(vec2(6005, 4005), TOLERANCE);
    expect(session.state().snapKind).toBeDefined();
  });
});

describe("a floor in Selecionar (M10.4)", () => {
  it("is not outlined under the cursor, while a wall is", () => {
    const session = box();
    session.pointerMove(vec2(3000, 1500), TOLERANCE);
    expect(previews(session)).toHaveLength(0);
    session.pointerMove(vec2(3000, 0), TOLERANCE);
    expect(previews(session).length).toBeGreaterThan(0);
  });

  it("is selected whole by one click, with its outline", () => {
    const session = box();
    click(session, 3000, 1500);
    expect([...session.state().selection]).toEqual([roomOf(session).id]);
    expect(previews(session).filter((p) => p.source === SELECTED_SOURCE)).toHaveLength(4);
  });

  it("is entered by two clicks and left with Esc", () => {
    const session = box();
    click(session, 3000, 1500);
    click(session, 3000, 1500);
    expect(session.state().hintKey).toBe(FLOOR_HINTS.room);
    expect(session.escape()).toBe(true);
    expect(session.state().hintKey).toBe(SELECT_HINT);
  });

  it("sets where the tiles start inside an entered wet room, in one undo step", () => {
    const session = box();
    const room = roomOf(session);
    session.execute(setElementProps(room.id, { ...room.props, wetArea: true }));
    click(session, 3000, 1500);
    click(session, 3000, 1500);
    click(session, 1200, 1100);
    const props = () =>
      session.document.model().elements.get(room.id)?.props as unknown as RoomProps;
    expect(props().patternOrigin).toEqual(vec2(1200, 1100));
    session.undo();
    expect(props().patternOrigin).toBeUndefined();
  });

  it("moves a corner of an entered floor", () => {
    const session = open();
    session.activateTool("floor");
    for (const [x, y] of [
      [0, 0],
      [3000, 0],
      [3000, 2000],
      [0, 2000],
    ] as const)
      click(session, x, y);
    session.finish();
    session.activateTool("select");
    click(session, 1500, 900);
    click(session, 1500, 900);
    expect(session.state().hintKey).toBe(FLOOR_HINTS.floor);
    click(session, 3000, 2000);
    expect(session.state().hintKey).toBe(FLOOR_HINTS.stretch);
    click(session, 4000, 2500);
    const floor = kindOf(session, "floor");
    expect((floor?.props as { boundary: unknown[] }).boundary[2]).toEqual(vec2(4000, 2500));
  });
});
