/** DXF out of one editor and back into another (M1.6), through the real writer and reader. */
import { vec2, type ModelSnapshot } from "@grafita/core";
import { writeDxf } from "@grafita/interop";
import { readDxf } from "@grafita/interop/dxf-read";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { dxfItems } from "./export-drawing.ts";
import { pdfImages, pdfItems } from "./export-pdf.ts";
import { planImport } from "./import-drawing.ts";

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

const open = () => {
  const opened = openEditor(empty, { groundLevelName: "Térreo", onCommandError: vi.fn() });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

const kinds = (session: ReturnType<typeof open>): string[] =>
  [...session.document.model().elements.values()].map((e) => e.kind).sort();

describe("DXF exchange in the editor", () => {
  it("exports the drawn plan and imports it back as one undoable step", () => {
    const source = open();
    source.activateTool("circle");
    source.pointerDown(vec2(0, 0), 0.001);
    source.pointerDown(vec2(500, 0), 0.001);
    source.activateTool("text");
    source.pointerDown(vec2(1000, 1000), 0.001);
    source.enterText("Sala");
    const model = source.document.model();
    const text = writeDxf(dxfItems(model, source.state().scene.primitives));

    const read = readDxf(text);
    if (!read.ok) throw new Error(read.error.code);
    const target = open();
    const plan = planImport(target.document.model(), target.levelId, read.value);
    expect(plan?.added).toBe(2);
    if (plan?.command === undefined) throw new Error("no command");
    target.execute(plan.command);
    expect(kinds(target)).toEqual(["circle", "text"]);
    target.undo();
    expect(kinds(target)).toEqual([]);
  });

  it("creates the layers the drawing uses and skips bodies the registry refuses", () => {
    const target = open();
    const plan = planImport(target.document.model(), target.levelId, {
      layers: ["Paredes"],
      bodies: [
        {
          kind: "detail-line",
          props: { start: { x: 0, y: 0 }, end: { x: 10, y: 0 } },
          layer: "Paredes",
        },
        { kind: "detail-line", props: { start: { x: 0, y: 0 } } },
        { kind: "unknown-kind", props: {} },
      ],
      skipped: { SPLINE: 2 },
      unitScale: 1,
      truncated: false,
    });
    expect(plan?.added).toBe(1);
    expect(plan?.skipped).toBe(4);
    if (plan?.command === undefined) throw new Error("no command");
    target.execute(plan.command);
    const model = target.document.model();
    const [layer] = [...model.layers.values()];
    expect(layer?.name).toBe("Paredes");
    expect([...model.elements.values()][0]?.layerId).toBe(layer?.id);
  });

  it("refuses a reply that is not a drawing", () => {
    const target = open();
    expect(planImport(target.document.model(), target.levelId, { bodies: "x" })).toBeUndefined();
  });

  it("gives the PDF each line's pen and leaves interface-only lines out", () => {
    const source = open();
    source.activateTool("dimensionLinear");
    source.pointerDown(vec2(0, 0), 0.001);
    source.pointerDown(vec2(1000, 0), 0.001);
    source.pointerDown(vec2(500, 300), 0.001);
    const { primitives, images } = source.state().scene;
    const pens = new Set(pdfItems(primitives).map((item) => item.pen));
    expect(pens).toEqual(new Set(["dimension"]));
    expect(pdfImages(source.document.model(), images)).toEqual([]);
    const ghost = {
      source: primitives[0]?.source ?? "",
      assetId: "x",
      matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
    };
    expect(pdfImages(source.document.model(), [ghost as never])).toEqual([]);
  });
});
