import {
  STANDARD_TYPES,
  vec2,
  WALL,
  type ModelSnapshot,
  type Vec2,
  type WallLayer,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import {
  addLayer,
  backToType,
  compositionOf,
  editLayer,
  layerPatch,
  layersCommand,
  moveLayer,
  removeLayer,
  saveAsType,
  withTotal,
} from "./wall-layers.ts";

const layers: WallLayer[] = [
  { material: "plaster", thickness: 20 },
  { material: "masonry", thickness: 140, role: "core" },
  { material: "plaster", thickness: 20 },
];

const must = <T>(value: T | undefined): T => {
  if (value === undefined) throw new Error("missing");
  return value;
};

const oneWall = () => {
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
  const opened = openEditor(snapshot, {
    groundLevelName: "T",
    onCommandError: vi.fn(),
    translate: (k) => k,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  const session = opened.value;
  session.activateTool("wall");
  for (const [x, y] of [
    [0, 0],
    [4000, 0],
  ] as const) {
    session.pointerMove(vec2(x, y), 1);
    session.pointerDown(vec2(x, y), 1);
  }
  session.escape();
  return session;
};

describe("wall layers (M5B.17)", () => {
  it("adds, removes and moves layers, keeping the core", () => {
    expect(addLayer(layers, 0)?.map((l) => l.thickness)).toEqual([20, 20, 140, 20]);
    expect(removeLayer(layers, 1)).toBeUndefined();
    expect(removeLayer(layers, 2)?.length).toBe(2);
    expect(moveLayer(layers, 0, -1)).toBeUndefined();
    expect(moveLayer(layers, 0, 1)?.map((l) => l.material)).toEqual([
      "masonry",
      "plaster",
      "plaster",
    ]);
  });

  it("changes the core with the total, and keeps one core", () => {
    expect(withTotal(layers, 250)?.[1]?.thickness).toBe(210);
    expect(withTotal(layers, 30)).toBeUndefined();
    const two = editLayer(layers, 0, { role: "core" });
    expect(two.filter((l) => l.role === "core")).toHaveLength(1);
    expect(layerPatch("thickness", "35,5")).toEqual({ thickness: 35.5 });
    expect(layerPatch("thickness", "0")).toBeUndefined();
    expect(layerPatch("fill", "hatch")).toEqual({ fill: "hatch" });
    expect(layerPatch("fill", "x")).toBeUndefined();
  });

  it("makes the wall's own composition, saves it as a type and goes back", () => {
    const session = oneWall();
    const wall = () => [...session.document.model().elements.values()].find((e) => e.kind === WALL);
    const first = must(wall());
    expect(compositionOf(session.document.model(), first)?.custom).toBe(false);
    session.document.execute(layersCommand(first, layers));
    const own = must(wall());
    expect(compositionOf(session.document.model(), own)).toMatchObject({
      custom: true,
      total: 180,
      core: 1,
    });
    const types = session.document.model().types.size;
    session.document.execute(must(saveAsType(session.document.model(), own, "Parede da sala")));
    const saved = wall();
    expect(session.document.model().types.size).toBe(types + 1);
    expect(saved?.props["layers"]).toBeUndefined();
    session.document.undo();
    session.document.execute(must(backToType(must(wall()))));
    expect(wall()?.props["layers"]).toBeUndefined();
    expect((wall()?.props["end"] as Vec2).x).toBe(4000);
  });
});
