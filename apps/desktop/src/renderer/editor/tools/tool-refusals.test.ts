/** The tools' refusals and previews through the session: empty picks, bad values, degenerate input. */
import {
  CIRCLE,
  DETAIL_LINE,
  vec2,
  type CommandError,
  type Element,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { placeImage } from "../exchange/place-image.ts";
import { openEditor } from "../open-editor.ts";
import { EDIT_HINTS } from "./edit-tools.ts";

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
const T = 0.001;

const open = () => {
  const onCommandError = vi.fn<(e: CommandError) => void>();
  const opened = openEditor(empty, { groundLevelName: "Térreo", onCommandError });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};
type Session = ReturnType<typeof open>;

const count = (session: Session): number => session.document.model().elements.size;
const ofKind = (session: Session, kind: string): Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === kind);
/** Moves to every point, then clicks it, so previews run between the clicks. */
const walk = (session: Session, points: readonly (readonly [number, number])[], tolerance = T) => {
  for (const [x, y] of points) {
    session.pointerMove(vec2(x, y), tolerance);
    session.pointerDown(vec2(x, y), tolerance);
  }
};
const line = (session: Session, a: readonly [number, number], b: readonly [number, number]) => {
  session.activateTool("line");
  walk(session, [a, b]);
  session.escape();
};

const TOOLS = [
  "select",
  "line",
  "polyline",
  "rectangle",
  "circle",
  "arc",
  "polygon",
  "move",
  "copy",
  "rotate",
  "scale",
  "mirror",
  "array",
  "offset",
  "trim",
  "extend",
  "calibrate",
  "text",
  "dimensionLinear",
  "dimensionChain",
  "dimensionAuto",
  "hatch",
];

describe("tool refusals", () => {
  it("previews every tool and adds nothing from clicks in empty space or bad values", () => {
    const session = open();
    for (const tool of TOOLS) {
      session.activateTool(tool);
      session.pointerMove(vec2(5, 5), T);
      session.typed("-1");
      session.typed("1.5");
      walk(session, [
        [5, 5],
        [5, 5],
      ]);
      session.finish();
      session.pointerMove(vec2(9, 9), T);
      session.escape();
    }
    expect(ofKind(session, CIRCLE)).toHaveLength(0);
    expect(ofKind(session, "dimension")).toHaveLength(0);
  });

  it("refuses trim, extend and offset where they cannot work", () => {
    const session = open();
    line(session, [0, 0], [100, 0]);
    session.activateTool("circle");
    walk(session, [
      [500, 0],
      [510, 0],
    ]);
    const before = count(session);
    session.activateTool("trim");
    session.pointerDown(vec2(50, 0), 1);
    expect(session.state().hintKey).toBe(EDIT_HINTS.nothing);
    session.activateTool("extend");
    session.pointerDown(vec2(510, 0), 1);
    expect(session.state().hintKey).toBe(EDIT_HINTS.nothing);
    session.activateTool("offset");
    session.pointerDown(vec2(300, 300), 1);
    expect(session.state().hintKey).toBe(EDIT_HINTS.nothing);
    session.pointerDown(vec2(510, 0), 1);
    session.pointerMove(vec2(500, 0), T);
    session.pointerDown(vec2(500, 0), T);
    expect(session.state().hintKey).toBe(EDIT_HINTS.nothing);
    expect(count(session)).toBe(before);
  });

  it("skips degenerate shapes and transforms", () => {
    const session = open();
    session.activateTool("rectangle");
    walk(session, [
      [0, 0],
      [100, 0],
    ]);
    session.activateTool("arc");
    walk(session, [
      [0, 0],
      [50, 0],
      [100, 0],
    ]);
    session.activateTool("polyline");
    walk(session, [[0, 0]]);
    session.finish();
    expect(count(session)).toBe(0);
    line(session, [0, 0], [100, 0]);
    session.activateTool("select");
    session.pointerDown(vec2(50, 0), 1);
    // Rotate: a click on the centre gives no direction, so nothing turns (M5B.11).
    session.activateTool("rotate");
    walk(session, [
      [50, 0],
      [50, 0],
    ]);
    session.escape();
    session.activateTool("scale");
    walk(session, [
      [0, 0],
      [0, 0],
      [10, 10],
    ]);
    walk(session, [[0, 0]]);
    session.escape();
    session.activateTool("select");
    session.pointerDown(vec2(0, 0), 1);
    session.activateTool("array");
    session.typed("4");
    walk(session, [
      [0, 0],
      [0, 100],
    ]);
    expect(ofKind(session, DETAIL_LINE)).toHaveLength(4);
  });

  it("dimensions only paths, cancels a short chain and ignores an empty text", () => {
    const session = open();
    session.activateTool("circle");
    walk(session, [
      [0, 0],
      [100, 0],
    ]);
    session.activateTool("dimensionAuto");
    session.pointerDown(vec2(100, 0), 1);
    session.pointerDown(vec2(900, 900), 1);
    session.activateTool("dimensionChain");
    walk(session, [[0, 0]]);
    session.finish();
    walk(session, [
      [0, 0],
      [10, 0],
    ]);
    session.finish();
    session.pointerMove(vec2(5, 5), T);
    session.finish();
    session.activateTool("text");
    session.enterText("ignored");
    walk(session, [[0, 0]]);
    session.enterText("   ");
    session.activateTool("hatch");
    session.pointerDown(vec2(5000, 5000), T);
    expect(ofKind(session, "dimension")).toHaveLength(0);
    expect(ofKind(session, "text")).toHaveLength(0);
    expect(ofKind(session, "hatch")).toHaveLength(0);
  });

  it("calibrates only on an image, from two distinct points", () => {
    const session = open();
    const png = Uint8Array.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0,
      10, 0, 0, 0, 10, 8, 6, 0, 0, 0,
    ]);
    const command = placeImage(session.levelId, {
      mime: "image/png",
      data: btoa(String.fromCharCode(...png)),
    });
    if (command === undefined) throw new Error("image");
    session.document.execute(command);
    session.activateTool("calibrate");
    session.pointerDown(vec2(-50, -50), T);
    expect(session.state().hintKey).toBe("hint.calibrateNoImage");
    walk(session, [
      [10, 10],
      [10, 10],
      [60, 10],
    ]);
    session.pointerMove(vec2(70, 70), T);
    session.typed("-5");
    session.typed("100");
    const image = ofKind(session, "image")[0]?.props as { width: number };
    expect(image.width).toBeCloseTo(200);
  });
});
