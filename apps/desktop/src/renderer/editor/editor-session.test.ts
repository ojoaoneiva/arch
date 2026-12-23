import {
  DETAIL_LINE,
  toSnapshot,
  vec2,
  type CommandError,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { UNAVAILABLE_HINT } from "./editor-session.ts";
import { openEditor } from "./open-editor.ts";
import { LINE_HINTS } from "./tools/draw-tools.ts";
import { SELECT_HINT } from "./tools/select-tool.ts";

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

const open = (snapshot = empty, onCommandError = vi.fn<(e: CommandError) => void>()) => {
  const opened = openEditor(snapshot, { groundLevelName: "Térreo", onCommandError });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

const drawLine = (session: ReturnType<typeof open>) => {
  session.activateTool("line");
  session.pointerDown(vec2(0, 0), 5);
  session.pointerDown(vec2(1000, 0), 5);
  session.activateTool(undefined);
};

const firstStart = (session: ReturnType<typeof open>) => {
  const first = session.state().scene.primitives[0];
  return first?.kind === "line" ? first.a : undefined;
};

describe("editor session", () => {
  it("adds a ground level outside the history", () => {
    const session = open();
    const model = session.document.model();
    expect([...model.levels.values()].map((l) => l.name)).toEqual(["Térreo"]);
    expect(session.state()).toMatchObject({
      canUndo: false,
      elementCount: 0,
      hintKey: SELECT_HINT,
    });
  });

  it("draws, selects, moves, undoes and redoes", () => {
    const session = open();
    const listener = vi.fn();
    session.subscribe(listener);
    drawLine(session);
    expect(session.state().elementCount).toBe(1);
    session.pointerDown(vec2(500, 2), 5);
    expect(session.state().scene.selected.size).toBe(1);
    session.activateTool("move");
    session.pointerDown(vec2(500, 0), 5);
    session.pointerMove(vec2(500, 300), 5);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    session.pointerDown(vec2(500, 300), 5);
    expect(firstStart(session)).toEqual(vec2(0, 300));
    session.undo();
    expect(firstStart(session)).toEqual(vec2(0, 0));
    session.undo();
    expect(session.state()).toMatchObject({ elementCount: 0, canRedo: true });
    expect(session.state().scene.selected.size).toBe(0);
    session.redo();
    expect(session.state().elementCount).toBe(1);
    expect(listener).toHaveBeenCalled();
  });

  it("keeps existing levels and elements when reopening", () => {
    const first = open();
    drawLine(first);
    const reopened = open(toSnapshot(first.document.model()));
    expect(reopened.state().elementCount).toBe(1);
    expect(reopened.document.model().levels.size).toBe(1);
    expect([...reopened.document.model().elements.values()][0]?.kind).toBe(DETAIL_LINE);
  });

  it("reports failed commands and unknown tools", () => {
    const onError = vi.fn<(e: CommandError) => void>();
    const session = open(empty, onError);
    session.activateTool("line");
    session.pointerDown(vec2(0, 0), 5);
    session.pointerDown(vec2(1e9, 0), 5);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "invalid-props" }));
    session.activateTool("roof");
    expect(session.state().hintKey).toBe(UNAVAILABLE_HINT);
    session.pointerDown(vec2(0, 0), 5);
    session.pointerMove(vec2(0, 0), 5);
    expect(session.state().elementCount).toBe(0);
    expect(LINE_HINTS.start).toBe("hint.lineStart");
  });

  it("rejects a hostile snapshot", () => {
    const result = openEditor({ ...empty, version: 99 } as unknown as ModelSnapshot, {
      groundLevelName: "x",
      onCommandError: vi.fn(),
    });
    expect(result).toEqual({ ok: false, error: { code: "invalid-project" } });
  });
});
