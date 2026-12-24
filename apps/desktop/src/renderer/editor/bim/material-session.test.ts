import { ROOM, STANDARD_TYPES, vec2, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { MATERIAL_HINTS } from "../tools/bim/material-tool.ts";
import { INITIAL_DEFAULTS } from "../tools/bim/bim-defaults.ts";
import { toolChange, toolPanel } from "./tool-fields.ts";
import { elementFields } from "./element-fields.ts";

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
const click = (s: Session, x: number, y: number): void => {
  s.pointerMove(vec2(x, y), 1);
  s.pointerDown(vec2(x, y), 1);
};

const box = (): Session => {
  const s = open();
  s.activateTool("wall");
  for (const [x, y] of [
    [0, 0],
    [4000, 0],
    [4000, 3000],
    [0, 3000],
    [0, 0],
  ] as const)
    click(s, x, y);
  s.escape();
  s.activateTool("room");
  click(s, 2000, 1500);
  return s;
};

describe("Materiais (M5B.21)", () => {
  it("lists the library in blocks and applies the floor to the clicked room", () => {
    const s = box();
    const panel = toolPanel("materials", s.document.model(), INITIAL_DEFAULTS, s.levelId);
    const groups = new Set(panel?.fields[0]?.options?.map((o) => o.group));
    expect([...groups]).toEqual(["materials.group.floor", "materials.group.wall"]);
    expect(toolChange("materials", INITIAL_DEFAULTS, "finish", "tile-48")).toEqual({
      material: "tile-48",
    });
    s.activateTool("materials");
    expect(s.state().hintKey).toBe(MATERIAL_HINTS.pick);
    click(s, 2000, 1500);
    const room = [...s.document.model().elements.values()].find((e) => e.kind === ROOM);
    expect(room?.props["floorMaterial"]).toBe("wood-herringbone");
    // The pattern shows in plan, in the floor pen, and the room's panel shows the material.
    const joints = s.state().scene.primitives.filter((p) => p.style === "floor");
    expect(joints.length).toBeGreaterThan(50);
    if (room === undefined) throw new Error("room");
    const floor = elementFields(s.document.model(), room).find((f) => f.key === "floorMaterial");
    expect(floor?.value).toBe("wood-herringbone");
    click(s, 9000, 9000);
    expect(s.state().hintKey).toBe(MATERIAL_HINTS.none);
  });
});
