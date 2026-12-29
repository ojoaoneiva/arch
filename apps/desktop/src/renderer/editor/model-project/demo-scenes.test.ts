import { LIBRARY_OBJECT } from "@grafita/core";
import { materialEntry, modelEntry } from "@grafita/content";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { demoExterior } from "./demo-exterior.ts";
import { demoInterior } from "./demo-interior.ts";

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

  it("builds the same scene every time", () => {
    expect(demoExterior("A")).toEqual(demoExterior("A"));
    expect(demoInterior("A").elements.length).toBe(demoInterior("B").elements.length);
  });
});
