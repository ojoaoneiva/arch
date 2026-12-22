import { DETAIL_LINE, newElementId, vec2, type ElementId, type LevelId } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { createLineTool, LINE_HINTS } from "./line-tool.ts";
import { createMoveTool, MOVE_HINTS } from "./move-tool.ts";
import { createSelectTool, SELECT_HINT } from "./select-tool.ts";
import { PREVIEW_SOURCE, type ToolContext } from "./tool.ts";

const levelId = "level" as LevelId;
const id = newElementId();
const line: DrawingPrimitive = {
  kind: "line",
  source: id,
  a: vec2(0, 0),
  b: vec2(1000, 0),
  style: "detail",
};
const context = (selection: ReadonlySet<ElementId> = new Set()): ToolContext => ({
  levelId,
  primitives: [line],
  selection,
  toleranceMm: 10,
});

describe("line tool", () => {
  it("chains lines from click to click and previews the next one", () => {
    const tool = createLineTool();
    expect(tool.start(context()).hintKey).toBe(LINE_HINTS.start);
    expect(tool.pointerMove(context(), vec2(5, 5)).preview).toEqual([]);
    expect(tool.pointerDown(context(), vec2(0, 0)).command).toBeUndefined();
    const preview = tool.pointerMove(context(), vec2(100, 0)).preview;
    expect(preview).toEqual([
      { kind: "line", source: PREVIEW_SOURCE, a: vec2(0, 0), b: vec2(100, 0), style: "detail" },
    ]);
    const first = tool.pointerDown(context(), vec2(100, 0));
    expect(first.command?.type).toBe("element.add");
    expect(tool.pointerDown(context(), vec2(100, 50)).command).toBeDefined();
  });

  it("ignores a second click on the same point", () => {
    const tool = createLineTool();
    tool.pointerDown(context(), vec2(0, 0));
    expect(tool.pointerDown(context(), vec2(0, 0)).command).toBeUndefined();
  });
});

describe("select tool", () => {
  it("picks within tolerance and clears on empty space", () => {
    const tool = createSelectTool();
    expect(tool.start(context()).hintKey).toBe(SELECT_HINT);
    expect(tool.pointerDown(context(), vec2(500, 5)).selection).toEqual(new Set([id]));
    expect(tool.pointerDown(context(), vec2(500, 500)).selection).toEqual(new Set());
    expect(tool.pointerMove(context(), vec2(0, 0)).selection).toBeUndefined();
  });
});

describe("move tool", () => {
  it("moves the element under the base point when nothing is selected", () => {
    const tool = createMoveTool();
    expect(tool.start(context()).hintKey).toBe(MOVE_HINTS.base);
    expect(tool.pointerMove(context(), vec2(0, 0)).preview).toEqual([]);
    const base = tool.pointerDown(context(), vec2(500, 0));
    expect(base.selection).toEqual(new Set([id]));
    const preview = tool.pointerMove(context(), vec2(500, 200)).preview;
    expect(preview[0]).toMatchObject({
      source: PREVIEW_SOURCE,
      a: vec2(0, 200),
      b: vec2(1000, 200),
    });
    const done = tool.pointerDown(context(), vec2(500, 200));
    expect(done.command?.type).toBe("transaction:move");
    expect(done.hintKey).toBe(MOVE_HINTS.base);
  });

  it("uses the current selection and skips a zero move or an empty pick", () => {
    const tool = createMoveTool();
    expect(tool.pointerDown(context(), vec2(9000, 9000)).hintKey).toBe(MOVE_HINTS.base);
    expect(tool.pointerDown(context(new Set([id])), vec2(9000, 9000)).hintKey).toBe(
      MOVE_HINTS.target,
    );
    expect(tool.pointerDown(context(), vec2(9000, 9000)).command).toBeUndefined();
    expect(DETAIL_LINE).toBe("detail-line");
  });
});
