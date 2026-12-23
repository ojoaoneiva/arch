/** The M1 tools end to end through the editor session: snapping, typed values, Esc and Enter. */
import {
  ARC,
  CIRCLE,
  DETAIL_LINE,
  POLYLINE,
  vec2,
  type CommandError,
  type Element,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";

const empty: ModelSnapshot = {
  version: 5,
  project: { id: "00000000-0000-4000-8000-000000000001", name: "Casa" },
  levels: [],
  layers: [],
  blocks: [],
  assets: [],
  types: [],
  elements: [],
  views: [],
  sheets: [],
};

/** Tiny tolerance: clicks land where they are, unless a test wants snapping. */
const T = 0.001;

const open = () => {
  const onCommandError = vi.fn<(e: CommandError) => void>();
  const opened = openEditor(empty, { groundLevelName: "Térreo", onCommandError });
  if (!opened.ok) throw new Error(opened.error.code);
  return { session: opened.value, onCommandError };
};
type Session = ReturnType<typeof open>["session"];

const elements = (session: Session): Element[] => [...session.document.model().elements.values()];
const ofKind = (session: Session, kind: string): Element[] =>
  elements(session).filter((e) => e.kind === kind);
const clicks = (
  session: Session,
  points: readonly (readonly [number, number])[],
  tolerance = T,
) => {
  for (const [x, y] of points) session.pointerDown(vec2(x, y), tolerance);
};
const line = (session: Session, a: readonly [number, number], b: readonly [number, number]) => {
  session.activateTool("line");
  clicks(session, [a, b]);
  session.escape();
};

describe("drawing tools", () => {
  it("draws a polyline that Esc keeps open and a click on the start closes", () => {
    const { session } = open();
    session.activateTool("polyline");
    clicks(session, [
      [0, 0],
      [100, 0],
      [100, 100],
    ]);
    expect(session.escape()).toBe(true);
    expect(ofKind(session, POLYLINE)[0]?.props).toMatchObject({ closed: false });
    clicks(session, [
      [0, 0],
      [100, 0],
      [100, 100],
    ]);
    session.pointerDown(vec2(0.5, 0.5), 5);
    expect(ofKind(session, POLYLINE)[1]?.props).toMatchObject({ closed: true });
    expect(session.escape()).toBe(false);
  });

  it("draws rectangles, circles, arcs and polygons", () => {
    const { session } = open();
    session.activateTool("rectangle");
    clicks(session, [
      [0, 0],
      [300, 200],
    ]);
    session.activateTool("circle");
    clicks(session, [
      [1000, 0],
      [1100, 0],
    ]);
    session.activateTool("arc");
    clicks(session, [
      [2000, 0],
      [2100, 100],
      [2200, 0],
    ]);
    session.activateTool("polygon");
    expect(session.typed("5")).toBe(true);
    clicks(session, [
      [3000, 0],
      [3100, 0],
    ]);
    const polylines = ofKind(session, POLYLINE).map((e) => (e.props["points"] as unknown[]).length);
    expect(polylines).toEqual([4, 5]);
    expect(ofKind(session, CIRCLE)[0]?.props).toMatchObject({ radius: 100 });
    expect(ofKind(session, ARC)).toHaveLength(1);
  });

  it("takes typed lengths along the cursor and polar values", () => {
    const { session } = open();
    session.activateTool("line");
    session.pointerDown(vec2(0, 0), T);
    session.pointerMove(vec2(0, 50), T);
    expect(session.typed("1200")).toBe(true);
    expect(session.typed("1000<0")).toBe(true);
    expect(session.typed("abc")).toBe(false);
    const ends = ofKind(session, DETAIL_LINE).map((e) => e.props["end"]);
    expect(ends[0]).toEqual(vec2(0, 1200));
    expect((ends[1] as { x: number }).x).toBeCloseTo(1000);
  });

  it("snaps to an endpoint within tolerance", () => {
    const { session } = open();
    line(session, [0, 0], [1000, 0]);
    session.activateTool("line");
    session.pointerDown(vec2(998, 3), 10);
    session.pointerDown(vec2(1000, 500), T);
    expect(ofKind(session, DETAIL_LINE)[1]?.props["start"]).toEqual(vec2(1000, 0));
    expect(session.state().snapKind).toBeUndefined();
  });
});

describe("modify tools", () => {
  it("copies, rotates, scales, mirrors and arrays the selection", () => {
    const { session } = open();
    line(session, [0, 0], [100, 0]);
    session.selectAll();
    session.activateTool("copy");
    clicks(session, [
      [0, 0],
      [0, 100],
      [0, 200],
    ]);
    expect(elements(session)).toHaveLength(3);
    session.escape();
    session.activateTool("select");
    session.escape();
    session.pointerDown(vec2(50, 0), 1);
    // M5B.11: a click on the line turns it around its own centre (50, 0); the next click, at
    // 90° from there, confirms.
    session.activateTool("rotate");
    clicks(session, [
      [0, 0],
      [50, 100],
    ]);
    const rotated = ofKind(session, DETAIL_LINE)[0]?.props["end"] as { x: number; y: number };
    expect(rotated.x).toBeCloseTo(50);
    expect(rotated.y).toBeCloseTo(50);
    session.activateTool("scale");
    clicks(session, [
      [0, 0],
      [0, 100],
      [0, 300],
    ]);
    expect((ofKind(session, DETAIL_LINE)[0]?.props["end"] as { y: number }).y).toBeCloseTo(150);
    session.activateTool("mirror");
    clicks(session, [
      [-50, 0],
      [-50, 10],
    ]);
    session.activateTool("array");
    session.typed("4");
    clicks(session, [
      [0, 0],
      [1000, 0],
    ]);
    expect(elements(session)).toHaveLength(3 + 1 + 3);
  });

  it("deletes the selection in one undo step", () => {
    const { session } = open();
    line(session, [0, 0], [100, 0]);
    line(session, [0, 50], [100, 50]);
    session.selectAll();
    session.deleteSelection();
    expect(elements(session)).toHaveLength(0);
    session.undo();
    expect(elements(session)).toHaveLength(2);
  });
});

describe("curve edits", () => {
  it("trims the middle of a line between two others", () => {
    const { session } = open();
    line(session, [0, 0], [300, 0]);
    line(session, [100, -50], [100, 50]);
    line(session, [200, -50], [200, 50]);
    session.activateTool("trim");
    session.pointerDown(vec2(150, 0), 1);
    expect(ofKind(session, DETAIL_LINE)).toHaveLength(4);
    session.undo();
    expect(ofKind(session, DETAIL_LINE)).toHaveLength(3);
  });

  it("extends a line to a boundary and offsets a circle by a typed distance", () => {
    const { session } = open();
    line(session, [0, 0], [100, 0]);
    line(session, [500, -50], [500, 50]);
    session.activateTool("extend");
    session.pointerDown(vec2(90, 0), 1);
    const extended = elements(session).find((e) => (e.props["start"] as { x: number }).x === 0);
    expect((extended?.props["end"] as { x: number }).x).toBeCloseTo(500);
    session.activateTool("circle");
    clicks(session, [
      [2000, 0],
      [2100, 0],
    ]);
    session.activateTool("offset");
    session.typed("20");
    clicks(
      session,
      [
        [2100, 0],
        [2500, 0],
      ],
      1,
    );
    const radii = ofKind(session, CIRCLE).map((e) => e.props["radius"]);
    expect(radii).toEqual([100, 120]);
  });
});

describe("selection", () => {
  it("selects by window (inside only) and crossing (touching), Shift toggles", () => {
    const { session } = open();
    line(session, [0, 0], [100, 0]);
    line(session, [50, -50], [50, 500]);
    session.activateTool("select");
    clicks(session, [
      [-10, -10],
      [200, 100],
    ]);
    expect(session.state().scene.selected.size).toBe(1);
    clicks(session, [
      [200, 100],
      [-10, -10],
    ]);
    expect(session.state().scene.selected.size).toBe(2);
    session.pointerDown(vec2(50, 400), 1, true);
    expect(session.state().scene.selected.size).toBe(1);
  });
});

describe("layers, groups and blocks", () => {
  it("hides and locks layers and draws on the current layer", async () => {
    const { putLayer } = await import("@grafita/core");
    const { session } = open();
    const layer = {
      id: "00000000-0000-4000-8000-0000000000aa",
      name: "Mob",
      visible: true,
      locked: false,
    };
    expect(session.execute(putLayer(layer as never))).toBe(true);
    session.setCurrentLayer(layer.id as never);
    line(session, [0, 0], [100, 0]);
    expect(elements(session)[0]?.layerId).toBe(layer.id);
    session.execute(putLayer({ ...layer, locked: true } as never));
    session.selectAll();
    expect(session.state().scene.selected.size).toBe(0);
    session.execute(putLayer({ ...layer, visible: false } as never));
    expect(session.state().scene.primitives).toHaveLength(0);
  });

  it("selects a group whole and places a block made from the selection", async () => {
    const { createBlock, groupElements } = await import("@grafita/core");
    const { session } = open();
    line(session, [0, 0], [100, 0]);
    line(session, [0, 50], [100, 50]);
    const ids = elements(session).map((e) => e.id);
    session.execute(groupElements(ids));
    session.activateTool("select");
    session.pointerDown(vec2(50, 0), 1);
    expect(session.state().scene.selected.size).toBe(2);
    const levelId = elements(session)[0]?.levelId as never;
    session.execute(createBlock({ name: "Sofá", ids, base: vec2(0, 0), levelId }));
    const blockId = [...session.document.model().blocks.keys()][0] as never;
    session.placeBlock(blockId);
    session.pointerMove(vec2(1000, 0), T);
    expect(session.state().scene.preview.length).toBeGreaterThan(1);
    session.pointerDown(vec2(1000, 0), T);
    expect(elements(session)).toHaveLength(2);
    expect(session.state().scene.primitives).toHaveLength(4);
  });
});

describe("annotations", () => {
  it("writes text, dimensions a chain and hatches a rectangle", () => {
    const { session } = open();
    session.activateTool("text");
    session.pointerDown(vec2(0, 0), T);
    expect(session.state().textEntry).toBe(true);
    session.enterText("  Sala  ");
    expect(ofKind(session, "text")[0]?.props["text"]).toBe("Sala");
    session.activateTool("dimensionChain");
    clicks(session, [
      [0, 0],
      [1000, 0],
      [2500, 0],
    ]);
    expect(session.finish()).toBe(true);
    session.pointerDown(vec2(0, 600), T);
    expect(ofKind(session, "dimension")[0]?.props).toMatchObject({ offset: 600 });
    session.activateTool("dimensionLinear");
    clicks(session, [
      [0, 0],
      [1000, 0],
      [500, -300],
    ]);
    expect(ofKind(session, "dimension")[1]?.props["offset"]).toBe(-300);
    session.activateTool("rectangle");
    clicks(session, [
      [0, 1000],
      [1000, 2000],
    ]);
    session.activateTool("hatch");
    session.typed("50");
    session.pointerDown(vec2(500, 1500), T);
    expect(ofKind(session, "hatch")[0]?.props).toMatchObject({ spacing: 50 });
    session.activateTool("dimensionAuto");
    session.pointerDown(vec2(500, 1000), 1);
    expect(ofKind(session, "dimension")).toHaveLength(3);
  });
});
