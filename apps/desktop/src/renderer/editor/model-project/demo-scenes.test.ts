import { LIBRARY_OBJECT } from "@grafita/core";
import { materialEntry, modelEntry } from "@grafita/content";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { demoDusk } from "./demo-dusk.ts";
import { demoExterior } from "./demo-exterior.ts";
import { demoInterior } from "./demo-interior.ts";
import { demoMaquette } from "./demo-maquette.ts";

const opened = (snapshot: ReturnType<typeof demoInterior>) => {
  const editor = openEditor(snapshot, {
    groundLevelName: "Térreo",
    onCommandError: vi.fn(),
    translate: (key) => key,
  });
  if (!editor.ok) throw new Error(editor.error.code);
  return editor.value.document.model();
};

describe("demonstration scenes (M8)", () => {
  it("opens the interior: a furnished room in the library's materials", () => {
    const model = opened(demoInterior("Interior"));
    const elements = [...model.elements.values()];
    const objects = elements.filter((e) => e.kind === LIBRARY_OBJECT);
    expect(objects.length).toBeGreaterThanOrEqual(5);
    expect(elements.filter((e) => e.kind === "furniture").length).toBeGreaterThanOrEqual(5);
    expect(objects.every((e) => modelEntry(String(e.props["model"])) !== undefined)).toBe(true);
    const room = elements.find((e) => e.kind === "room");
    for (const key of ["floorMaterial", "wallMaterial", "ceilingMaterial"])
      expect(materialEntry(String(room?.props[key]))).toBeDefined();
    expect([...model.views.values()].every((v) => v.kind === "3d")).toBe(true);
  });

  it("opens the exterior: the author's palms, trees and shrubs", () => {
    const model = opened(demoExterior("Exterior"));
    const elements = [...model.elements.values()];
    const models = new Set(
      elements.filter((e) => e.kind === LIBRARY_OBJECT).map((e) => String(e.props["model"])),
    );
    for (const id of ["coconut-palm", "tipuana", "boxwood", "olive"])
      expect(models.has(id)).toBe(true);
    expect([...models].every((id) => modelEntry(id) !== undefined)).toBe(true);
    expect(elements.some((e) => e.kind === "terrain")).toBe(true);
  });

  it("opens the maquette: eight storeys on a hill, seen through a long lens (M10.17)", () => {
    const model = opened(demoMaquette("Maquete"));
    expect([...model.levels.values()].filter((l) => l.repeats !== undefined).length).toBe(7);
    const kinds = new Set([...model.elements.values()].map((e) => e.kind));
    for (const kind of ["terrain", "stair", "column", "window", "slab"])
      expect(kinds.has(kind)).toBe(true);
    const [view] = [...model.views.values()];
    expect(view?.scene).toMatchObject({ style: "model-paper", lens: 16 });
  });

  it("opens the house at dusk: two pools, lamps of every kind and five views (M11.16)", () => {
    const model = opened(demoDusk("Dusk"));
    const elements = [...model.elements.values()];
    const count = (kind: string): number => elements.filter((e) => e.kind === kind).length;
    expect(count("pool")).toBe(2);
    expect(count("device")).toBeGreaterThan(50);
    expect([...model.views.values()].map((v) => v.scene?.hour)).toEqual(Array(5).fill(18.15));
    for (const e of elements) {
      if (e.kind === LIBRARY_OBJECT) expect(modelEntry(String(e.props["model"]))).toBeDefined();
      if (typeof e.props["finish"] === "string")
        expect(materialEntry(e.props["finish"]), e.props["finish"]).toBeDefined();
    }
  });

  it("builds the same scene every time", () => {
    expect(demoExterior("A")).toEqual(demoExterior("A"));
    expect(demoInterior("A").elements.length).toBe(demoInterior("B").elements.length);
  });
});
