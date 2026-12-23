// M5B: a finished insertion hands back to Selecionar; chains (walls) wait for Esc.
import { STANDARD_TYPES, vec2, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { HOVER_SOURCE } from "@grafita/render2d";
import { canvasCursor, hoverOutline } from "./hover.ts";
import { openEditor } from "./open-editor.ts";
import { createExtendTool, createTrimTool } from "./tools/edit-tools.ts";
import { createMoveTool } from "./tools/modify-tools.ts";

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

describe("finished insertions", () => {
  it("counts a placed piece of furniture, not each wall of a chain", () => {
    const session = open();
    session.activateTool("wall");
    click(session, 0, 0);
    click(session, 3000, 0);
    click(session, 3000, 2000);
    expect(session.state().finished).toBe(0);
    session.activateTool("furniture");
    click(session, 1000, 1000);
    expect(session.state().finished).toBe(0);
    click(session, 1000, 0);
    expect(session.state().finished).toBe(1);
  });

  it("drops a selection window just opened when Esc comes before any move", () => {
    const session = open();
    session.pointerDown(vec2(500, 500), 1);
    expect(session.state().hintKey).toBe("hint.selectWindow");
    expect(session.escape()).toBe(true);
    expect(session.state().hintKey).toBe("hint.select");
  });

  it("keeps trimming and extending after each pick", () => {
    expect(createTrimTool().repeats).toBe(true);
    expect(createExtendTool().repeats).toBe(true);
    expect(createMoveTool().repeats).toBeUndefined();
  });
});

describe("Selecionar under the cursor", () => {
  it("outlines the element a click would pick and keeps the arrow (M5B.7)", () => {
    const session = open();
    session.activateTool("wall");
    expect(session.state().cursor).toBe("crosshair");
    click(session, 0, 0);
    click(session, 3000, 0);
    session.escape();
    session.activateTool("select");
    session.pointerMove(vec2(1500, 500), 1);
    expect(session.state().cursor).toBe("default");
    session.pointerMove(vec2(1500, 0), 50);
    expect(session.state().cursor).toBe("default");
    const outline = session.state().scene.preview.filter((p) => p.source === HOVER_SOURCE);
    expect(outline.length).toBeGreaterThan(0);
    session.pointerMove(vec2(1500, 0), 50);
    expect(session.state().scene.preview.filter((p) => p.source === HOVER_SOURCE)).toEqual(outline);
  });

  it("draws nothing extra when nothing is under the cursor", () => {
    expect(hoverOutline([], undefined)).toEqual([]);
    expect(canvasCursor(undefined)).toBe("default");
  });
});
