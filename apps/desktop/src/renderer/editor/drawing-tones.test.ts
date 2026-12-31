import { putView, type View } from "@grafita/core";
import type { PlacedViewport } from "@grafita/views";
import { describe, expect, it, vi } from "vitest";
import { placeVanish } from "../canvas/vanishing-handle.tsx";
import type { PlacedTones } from "./drawing-tones.ts";
import { pdfSheets } from "./exchange/export-sheets.ts";
import { modelProject } from "./model-project/model-project.ts";
import { openEditor } from "./open-editor.ts";

/** The model project with its first section in Brutalista, in perspective, open. */
const brutalistSection = () => {
  const opened = openEditor(modelProject("Edifício"), {
    groundLevelName: "Térreo",
    onCommandError: vi.fn(),
    translate: (key) => key,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  const session = opened.value;
  const section = [...session.document.model().views.values()].find((v) => v.kind === "section");
  const view = { ...(section as View), style: "brutalist", perspective: {} } as const;
  session.execute(putView(view));
  session.openView({ kind: "view", id: view.id });
  return { session, id: view.id };
};

describe("what the 3D engine paints under a drawing (M10.23)", () => {
  it("is laid on the section's own millimetres, with its vanishing point in the middle", () => {
    const { session } = brutalistSection();
    const { tones, vanish, primitives } = session.state().scene;
    expect(tones).toHaveLength(1);
    expect(primitives.length).toBeGreaterThan(0);
    const [placed] = tones;
    expect(placed?.rect).toEqual(placed?.view.rect);
    expect(vanish).toBeDefined();
    session.openView({ kind: "level" });
    expect(session.state().scene.tones).toEqual([]);
    expect(session.state().scene.vanish).toBeUndefined();
  });

  it("moves the vanishing point as one command, and gives the default back", () => {
    const { session, id } = brutalistSection();
    const before = session.state().scene.vanish;
    placeVanish(session, { x: 3000.4, y: 1200.6 });
    expect(session.state().scene.vanish).toEqual({ x: 3000, y: 1201 });
    session.undo();
    expect(session.state().scene.vanish).toEqual(before);
    placeVanish(session, { x: 10, y: 10 });
    placeVanish(session, undefined);
    expect(session.state().scene.vanish).toEqual(before);
    expect(session.state().model.views.get(id)?.perspective).toEqual({});
  });

  it("follows the view to its place and scale on a sheet, and into the PDF", () => {
    const { session, id } = brutalistSection();
    const layout = session.sheetLayouts().find((l) => l.viewports.some((v) => v.view === id));
    if (layout === undefined) throw new Error("the section is on a sheet");
    const [placed] = session.sheetTones(layout) as [PlacedTones];
    const { rect, scale } = layout.viewports.find((v) => v.view === id) as PlacedViewport;
    expect(placed.rect.w).toBeCloseTo(placed.view.rect.w / scale);
    // Dimensions and titles reach past the building, never the other way round.
    expect(placed.rect.x).toBeGreaterThanOrEqual(rect.x - 1e-6);
    expect(placed.rect.y).toBeGreaterThanOrEqual(rect.y - 1e-6);
    const image = { mime: "image/png", data: "", matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
    const [sheet] = pdfSheets([layout], [[image as never]]);
    expect(sheet?.images).toHaveLength(1);
  });
});
