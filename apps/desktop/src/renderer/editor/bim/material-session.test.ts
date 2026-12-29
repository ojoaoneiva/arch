import { ROOM, setElementProps, STANDARD_TYPES, vec2, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { MATERIAL_HINTS } from "../tools/bim/material-tool.ts";
import { INITIAL_DEFAULTS } from "../tools/bim/bim-defaults.ts";
import { toolChange, toolPanel } from "./tool-fields.ts";
import { elementFields } from "./element-fields.ts";
import { importMaterial } from "../exchange/import-library.ts";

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
    expect([...groups].slice(0, 3)).toEqual([
      "materials.group.floor",
      "materials.group.wall",
      "library.categories.wood",
    ]);
    expect(toolChange("materials", INITIAL_DEFAULTS, "finish", "tile-48")).toEqual({
      material: "tile-48",
    });
    s.activateTool("materials");
    expect(s.state().hintKey).toBe(MATERIAL_HINTS.pick);
    click(s, 2000, 1500);
    const room = [...s.document.model().elements.values()].find((e) => e.kind === ROOM);
    expect(room?.props["floorMaterial"]).toBe("wood-herringbone");
    // The pattern shows in plan in wet areas only (M10.3), in the floor pen, and the room's
    // panel shows the material.
    const joints = () => s.state().scene.primitives.filter((p) => p.style === "floor").length;
    expect(joints()).toBe(0);
    if (room === undefined) throw new Error("room");
    s.execute(setElementProps(room.id, { ...room.props, wetArea: true }));
    expect(joints()).toBeGreaterThan(50);
    const floor = elementFields(s.document.model(), room).find((f) => f.key === "floorMaterial");
    expect(floor?.value).toBe("wood-herringbone");
    click(s, 9000, 9000);
    expect(s.state().hintKey).toBe(MATERIAL_HINTS.none);
  });

  it("lays library materials on the surface chosen, and the project's own (M8)", () => {
    const s = box();
    const roomOf = () => [...s.document.model().elements.values()].find((e) => e.kind === ROOM);
    s.setDefaults({ material: "marble-carrara", materialSurface: "ceiling" });
    s.activateTool("materials");
    click(s, 2000, 1500);
    expect(roomOf()?.props["ceilingMaterial"]).toBe("marble-carrara");
    s.setDefaults({ materialSurface: "auto" });
    click(s, 2000, 1500);
    expect(roomOf()?.props["floorMaterial"]).toBe("marble-carrara");
    s.setDefaults({ material: "paint-sage" });
    click(s, 2000, 1500);
    expect(roomOf()?.props["wallMaterial"]).toBe("paint-sage");
    const file = { mime: "image/png", data: "iVBORw0KGgo=" } as const;
    const look = { name: "Tijolo", average: [0.6, 0.3, 0.2] } as const;
    const made = importMaterial(s.document.model(), file, look);
    if (made === undefined) throw new Error("material");
    expect(s.execute(made.command)).toBe(true);
    s.setDefaults({ material: made.id, materialSurface: "wall" });
    click(s, 2000, 1500);
    const room = roomOf();
    if (room === undefined) throw new Error("room");
    expect(room.props["wallMaterial"]).toBe(made.id);
    const wall = elementFields(s.document.model(), room).find((f) => f.key === "wallMaterial");
    expect(wall?.options?.find((o) => o.value === made.id)).toMatchObject({
      label: "Tijolo",
      literal: true,
    });
    expect(toolChange("materials", INITIAL_DEFAULTS, "surface", "wall")).toEqual({
      materialSurface: "wall",
    });
    expect(toolChange("materials", INITIAL_DEFAULTS, "surface", "roof")).toBeUndefined();
    expect(
      toolPanel("materials", s.document.model(), s.state().defaults, s.levelId)?.titleKey,
    ).toBe("toolbar.materials");
  });
});
