import { describe, expect, it, vi } from "vitest";
import { openEditor } from "./open-editor.ts";
import { modelProject } from "./model-project/model-project.ts";

const open = () => {
  const opened = openEditor(modelProject("Casa"), {
    groundLevelName: "T",
    onCommandError: vi.fn(),
    translate: (k) => k,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

/** Picks the vertical partition wall at x = 3276 (it hosts doors). */
const pickWall = (session: ReturnType<typeof open>) => {
  session.pointerMove({ x: 3276, y: 2000 }, 50);
  session.pointerDown({ x: 3276, y: 2000 }, 50);
  return [...session.state().selection];
};

describe("copy, cut, paste and duplicate (M5C.2)", () => {
  it("pastes a wall with the doors it hosts where the cursor went, in one undo step", () => {
    const session = open();
    const count = () => session.document.model().elements.size;
    const [wall] = pickWall(session);
    const hosted = [...session.document.model().elements.values()].filter(
      (e) => e.props["hostId"] === wall,
    ).length;
    const before = count();
    session.copySelection();
    session.pointerMove({ x: 3276, y: 22000 }, 50);
    session.paste();
    expect(count()).toBe(before + 1 + hosted);
    expect(session.state().selection.size).toBe(1 + hosted);
    session.undo();
    expect(count()).toBe(before);
  });

  it("cuts and pastes back, and duplicates a step aside", () => {
    const session = open();
    const count = () => session.document.model().elements.size;
    const before = count();
    pickWall(session);
    session.cutSelection();
    expect(count()).toBeLessThan(before);
    session.paste();
    expect(count()).toBe(before);
    session.duplicateSelection();
    expect(count()).toBeGreaterThan(before);
  });
});
