// M5B.10 to M5B.14: the tools as the design's section 7 draws them.
import { STANDARD_TYPES, vec2, type Element, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { openEditor } from "../open-editor.ts";
import { nextOrientation, ORIENTATIONS } from "../bim/opening-flip.ts";
import { rotationAngle } from "./rotate-tool.ts";
import { CLEARANCE_PULL } from "./bim/clearance.ts";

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
  const opened = openEditor(snapshot, { groundLevelName: "T", onCommandError: () => undefined });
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
const texts = (session: Session): string[] =>
  session.state().scene.preview.flatMap((p) => (p.kind === "text" ? [p.text] : []));

/** A closed 6 m × 4 m room of four walls. */
const room = (session: Session): void => {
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
};

describe("Desenhar parede (M5B.10)", () => {
  it("shows the wall body, its length and the angle from the first click", () => {
    const session = open();
    session.activateTool("wall");
    click(session, 0, 0);
    session.pointerMove(vec2(6000, 0), 1);
    const preview = session.state().scene.preview;
    expect(preview.some((p) => p.kind === "fill")).toBe(true);
    expect(preview.some((p) => p.kind === "arc")).toBe(true);
    expect(texts(session)).toContain("6.00");
    session.pointerMove(vec2(0, 0), 1);
    expect(session.state().scene.preview.filter((p) => p.kind === "fill")).toHaveLength(0);
  });
});

describe("Inserir porta (M5B.12 to M5B.14)", () => {
  it("is pulled into a wall from 10 cm away and dimensions the wall on each side", () => {
    const session = open();
    room(session);
    session.activateTool("door");
    // 100 mm thick walls: 150 mm from the axis is 100 mm beyond the face.
    session.pointerMove(vec2(2000, -140), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    expect(texts(session).length).toBe(2);
    session.pointerMove(vec2(2000, -900), 1);
    expect(session.state().scene.preview).toHaveLength(0);
  });

  it("turns with Space before placing and, once placed, when selected", () => {
    const session = open();
    room(session);
    session.activateTool("door");
    session.pointerMove(vec2(2000, 0), 1);
    expect(session.flip()).toBe(true);
    click(session, 2000, 0);
    click(session, 1500, 500);
    const door = ofKind(session, "door")[0] as Element;
    const before = { side: door.props["side"], hinge: door.props["hinge"] };
    session.activateTool("select");
    session.selectAll();
    expect(session.state().selection.has(door.id)).toBe(true);
    expect(session.flip()).toBe(true);
    const after = ofKind(session, "door")[0] as Element;
    expect({ side: after.props["side"], hinge: after.props["hinge"] }).toEqual(
      nextOrientation(before as never),
    );
    session.escape();
    expect(session.flip()).toBe(false);
  });

  it("walks the four orientations and back", () => {
    let o = ORIENTATIONS[0] as (typeof ORIENTATIONS)[number];
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      seen.add(`${o.side}-${o.hinge}`);
      o = nextOrientation(o);
    }
    expect(seen.size).toBe(4);
    expect(o).toEqual(ORIENTATIONS[0]);
    expect(nextOrientation({})).toEqual(ORIENTATIONS[0]);
  });
});

describe("Inserir mobiliário e mover (M5B.13)", () => {
  it("dimensions the gaps to the walls and pulls the piece against a close one", () => {
    const session = open();
    room(session);
    session.activateTool("furniture");
    session.pointerMove(vec2(3000, 2000), 1);
    expect(texts(session).length).toBeGreaterThanOrEqual(3);
    expect(session.flip()).toBe(true);
    session.pointerMove(vec2(3000, 2000), 1);
    click(session, 3000, 2000);
    click(session, 3000, 2000);
    const piece = ofKind(session, "furniture")[0] as Element;
    expect(piece.props["rotation"]).toBeCloseTo(Math.PI / 2);
    expect(CLEARANCE_PULL).toBe(180);
  });

  it("dimensions the gaps of what is moved", () => {
    const session = open();
    room(session);
    session.activateTool("furniture");
    click(session, 3000, 2000);
    click(session, 3000, 3000);
    session.activateTool("select");
    session.selectAll();
    // Keep only the piece: Shift-clicks take the four walls out.
    for (const [x, y] of [
      [3000, 0],
      [6000, 2000],
      [3000, 4000],
      [0, 2000],
    ] as const)
      session.pointerDown(vec2(x, y), 20, true);
    expect(session.state().selection.size).toBe(1);
    session.activateTool("move");
    click(session, 3000, 2000);
    session.pointerMove(vec2(3100, 2000), 1);
    expect(texts(session).length).toBeGreaterThan(0);
  });
});

describe("Girar (M5B.11)", () => {
  it("turns around the element's centre by the cursor or a typed angle", () => {
    const session = open();
    session.activateTool("wall");
    click(session, 0, 0);
    click(session, 4000, 0);
    session.escape();
    session.activateTool("rotate");
    click(session, 1000, 0);
    session.pointerMove(vec2(2000, 3000), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    expect(session.typed("90")).toBe(true);
    const wall = ofKind(session, "wall")[0] as Element;
    const start = wall.props["start"] as { x: number; y: number };
    expect(start.x).toBeCloseTo(2000);
    expect(start.y).toBeCloseTo(-2000);
  });

  it("steps by 5° and locks to the quarters", () => {
    const c = vec2(0, 0);
    expect(rotationAngle(c, vec2(1000, 30))).toBe(0);
    expect(rotationAngle(c, vec2(30, 1000))).toBeCloseTo(Math.PI / 2);
    expect((rotationAngle(c, vec2(1000, 400)) * 180) / Math.PI).toBeCloseTo(20);
  });
});
