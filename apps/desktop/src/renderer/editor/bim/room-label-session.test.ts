import { ROOM, ROOM_SEPARATOR, STANDARD_TYPES, vec2, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { ROOM_LABEL_HINTS } from "../tools/room-label.ts";
import { SEPARATOR_HINTS } from "../tools/bim/room-separator-tool.ts";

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

const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};
const ofKind = (session: Session, kind: string) =>
  [...session.document.model().elements.values()].filter((e) => e.kind === kind);

/** A 6 × 4 m box of walls and one room in it, back in Selecionar. */
const boxWithRoom = (): Session => {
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
  return session;
};

describe("rooms in Selecionar (M5B.9)", () => {
  it("splits a room with a hidden separator that a toggle shows", () => {
    const session = boxWithRoom();
    session.activateTool("roomSeparator");
    expect(session.state().hintKey).toBe(SEPARATOR_HINTS.start);
    click(session, 3000, 100);
    click(session, 3000, 3900);
    const [separator] = ofKind(session, ROOM_SEPARATOR);
    expect(separator).toBeDefined();
    const drawn = () => session.state().scene.primitives.filter((p) => p.source === separator?.id);
    expect(drawn()).toHaveLength(0);
    session.setSeparators(true);
    expect(drawn()).toHaveLength(1);
    session.setSeparators(false);
    expect(drawn()).toHaveLength(0);
    // The room now fills only its half: 2.92 × 3.85 m (walls 150 mm, separator 2 mm).
    const texts = session
      .state()
      .scene.primitives.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    expect(texts.some((text) => text.startsWith("11,2") || text.startsWith("11.2"))).toBe(true);
  });

  it("moves a selected room's name inside the room only", () => {
    const session = boxWithRoom();
    const [room] = ofKind(session, ROOM);
    session.select([room?.id ?? ("" as never)]);
    const name = session
      .state()
      .scene.primitives.find((p) => p.kind === "text" && p.source === room?.id);
    if (name?.kind !== "text") throw new Error("no name");
    click(session, name.position.x, name.position.y);
    expect(session.state().hintKey).toBe(ROOM_LABEL_HINTS.move);
    click(session, name.position.x + 20000, name.position.y);
    expect(session.state().hintKey).toBe(ROOM_LABEL_HINTS.outside);
    click(session, name.position.x + 2000, name.position.y + 500);
    const label = ofKind(session, ROOM)[0]?.props["label"] as { x: number; y: number };
    expect(label.x).toBeCloseTo(3500, 0);
    expect(label.y).toBeCloseTo(2500, 0);
  });

  it("drags a selected room's name and drops it on release", () => {
    const session = boxWithRoom();
    const [room] = ofKind(session, ROOM);
    session.select([room?.id ?? ("" as never)]);
    const name = session
      .state()
      .scene.primitives.find((p) => p.kind === "text" && p.source === room?.id);
    if (name?.kind !== "text") throw new Error("no name");
    session.pointerDown(name.position, 1);
    session.pointerMove(vec2(name.position.x + 1000, name.position.y), 1);
    session.pointerUp(vec2(name.position.x + 1000, name.position.y), 1);
    const label = ofKind(session, ROOM)[0]?.props["label"] as { x: number; y: number };
    expect(label.x).toBeCloseTo(name.position.x + 1000, -1);
  });

  it("renames a room with a double click on its name", () => {
    const session = boxWithRoom();
    const [room] = ofKind(session, ROOM);
    const name = session
      .state()
      .scene.primitives.find((p) => p.kind === "text" && p.source === room?.id);
    if (name?.kind !== "text") throw new Error("no name");
    click(session, name.position.x, name.position.y);
    click(session, name.position.x, name.position.y);
    expect(session.state().textEntry).toBe(true);
    expect(session.state().textValue).toBe(room?.props["name"]);
    session.enterText("  Estar  ");
    expect(ofKind(session, ROOM)[0]?.props["name"]).toBe("Estar");
  });
});
