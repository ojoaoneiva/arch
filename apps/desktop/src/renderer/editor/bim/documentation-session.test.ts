import {
  DEVICE,
  putSheet,
  putView,
  removeSheet,
  removeView,
  STANDARD_TYPES,
  vec2,
  type CommandError,
  type Element,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { pdfSheets, sheetPdfItems } from "../exchange/export-sheets.ts";
import { openEditor } from "../open-editor.ts";
import { DEVICE_HINTS } from "../tools/bim/device-tool.ts";
import { SECTION_HINTS } from "../tools/bim/section-tool.ts";
import { UNAVAILABLE_HINT } from "../editor-session.ts";
import { LEVEL_TARGET } from "../view-target.ts";
import { drawingStyle } from "@grafita/render2d";
import { addViewport, newPlanView, newSheet, removeViewport, sortedViews } from "./saved-views.ts";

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

const t = (key: string, values?: Readonly<Record<string, string>>): string =>
  values === undefined ? key : `${key}:${Object.values(values).join(",")}`;

const open = (onCommandError = vi.fn<(e: CommandError) => void>()) => {
  const opened = openEditor(snapshot, { groundLevelName: "Térreo", onCommandError, translate: t });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

type Session = ReturnType<typeof open>;

const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};

const devices = (session: Session): Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === DEVICE);

const drawWall = (session: Session): void => {
  session.activateTool("wall");
  click(session, 0, 0);
  click(session, 4000, 0);
  session.finish();
};

describe("documentation in the editor (M3)", () => {
  it("anchors outlets to the nearest wall and refuses them away from walls", () => {
    const session = open();
    drawWall(session);
    session.activateTool("outlet");
    expect(session.state().hintKey).toBe(DEVICE_HINTS.electrical);
    session.pointerMove(vec2(2000, 3000), 1);
    expect(session.state().hintKey).toBe(DEVICE_HINTS.wall);
    click(session, 2000, 3000);
    expect(devices(session)).toHaveLength(0);
    session.pointerMove(vec2(2000, 300), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 2000, 300);
    const [outlet] = devices(session);
    expect(outlet?.props["symbol"]).toBe("outlet-mid");
    expect(outlet?.props["height"]).toBe(1100);
    const position = outlet?.props["position"] as { x: number; y: number };
    expect(position.y).toBeCloseTo(75, 0);
    expect(outlet?.props["rotation"]).toBeCloseTo(Math.PI / 2, 5);
  });

  it("places luminaires where the click is, with the chosen symbol", () => {
    const session = open();
    session.setDefaults({ lightingSymbol: "pendant" });
    session.activateTool("luminaire");
    expect(session.state().hintKey).toBe(DEVICE_HINTS.lighting);
    click(session, 1000, 1000);
    const [light] = devices(session);
    expect(light?.props["symbol"]).toBe("pendant");
    expect(light?.props["height"]).toBe(2600);
    expect(light?.props["position"]).toEqual({ x: 1000, y: 1000 });
  });

  it("places any symbol with Símbolos, its system taken from the symbol (M5B.16)", () => {
    const session = open();
    session.setDefaults({ symbol: "pendant" });
    session.activateTool("symbols");
    expect(session.state().hintKey).toBe("hint.symbolPlace");
    click(session, 1000, 1000);
    const [light] = devices(session);
    expect(light?.props).toMatchObject({ system: "lighting", symbol: "pendant", height: 2600 });
  });

  it("draws a section with two clicks and shows it read-only", () => {
    const session = open();
    drawWall(session);
    session.activateTool("section");
    expect(session.state().hintKey).toBe(SECTION_HINTS.start);
    click(session, 2000, -1000);
    session.pointerMove(vec2(2000, 1000), 1);
    expect(session.state().scene.preview.length).toBeGreaterThanOrEqual(2);
    click(session, 2000, 1000);
    session.activateTool("elevation");
    click(session, -1000, 500);
    click(session, -1000, 500);
    click(session, 5000, -1000);
    click(session, 5000, 1000);
    const views = sortedViews(session.document.model());
    expect(views.map((v) => v.name)).toEqual(["views.new.section:A", "views.new.elevation:1"]);
    const section = views[0];
    if (section === undefined) throw new Error("no section");
    session.openView({ kind: "view", id: section.id });
    expect(session.state().drawable).toBe(false);
    expect(session.state().scene.primitives.length).toBeGreaterThan(0);
    session.activateTool("wall");
    expect(session.state().hintKey).not.toBe("hint.wallStart");
    session.setLevel(session.levelId);
    expect(session.state().target).toEqual(LEVEL_TARGET);
  });

  it("opens plan views on their level and falls back when they are deleted", () => {
    const session = open();
    drawWall(session);
    const model = session.document.model();
    const view = newPlanView(model, session.levelId, "electrical", t);
    expect(session.execute(putView(view))).toBe(true);
    session.openView({ kind: "view", id: view.id });
    expect(session.state().drawable).toBe(true);
    expect(session.state().scene.primitives.length).toBeGreaterThan(0);
    session.activateTool("wall");
    expect(session.state().hintKey).toBe("hint.wallStart");
    const ceiling = newPlanView(model, session.levelId, "ceiling", t);
    expect(ceiling.kind).toBe("ceiling");
    expect(session.execute(removeView(view.id))).toBe(true);
    expect(session.state().target).toEqual(LEVEL_TARGET);
    session.openView({ kind: "view", id: view.id });
    expect(session.state().target).toEqual(LEVEL_TARGET);
  });

  it("filters renovation plans by phase and fills each view by its style", () => {
    const session = open();
    drawWall(session);
    const model = session.document.model();
    const demolition = newPlanView(model, session.levelId, "demolition", t);
    expect(demolition).toMatchObject({ template: "general", phases: ["existing", "demolished"] });
    const construction = newPlanView(model, session.levelId, "construction", t);
    expect(construction.phases).toEqual(["existing", "new"]);
    expect(newPlanView(model, session.levelId, "general", t).phases).toBeUndefined();
    const level = session.state().scene;
    const shown = { ...construction, style: "presentation" as const };
    expect(session.execute(putView(shown))).toBe(true);
    session.openView({ kind: "view", id: shown.id });
    const { inks, papers } = session.state().scene;
    expect(inks.base.style).toBe(drawingStyle("presentation"));
    expect(papers).toEqual([{ color: [1, 1, 1] }]);
    expect(level.inks.base.style).toBe(drawingStyle("technical"));
    expect(level.papers).toEqual([]);
  });

  it("lays out sheets and turns them into coloured PDF pages", () => {
    const session = open();
    drawWall(session);
    session.activateTool("outlet");
    click(session, 1000, 300);
    const view = newPlanView(session.document.model(), session.levelId, "electrical", t);
    session.execute(putView(view));
    const sheet = newSheet(session.document.model(), view.id, t);
    expect(sheet.number).toBe("E01");
    expect(sheet.viewports).toHaveLength(1);
    expect(newSheet(session.document.model(), undefined, t).viewports).toHaveLength(0);
    expect(session.execute(putSheet(sheet))).toBe(true);
    session.openView({ kind: "sheet", id: sheet.id });
    expect(session.state().drawable).toBe(false);
    expect(session.state().scene.images).toHaveLength(0);
    const [layout] = session.sheetLayouts();
    expect(layout?.width).toBe(841);
    const pages = pdfSheets(session.sheetLayouts());
    const { electrical } = drawingStyle("technical").lines;
    expect(pages[0]?.items.some((i) => i.color === electrical)).toBe(true);
    expect(session.execute(addViewport(sheet, view.id))).toBe(true);
    const twice = session.document.model().sheets.get(sheet.id);
    expect(twice?.viewports).toHaveLength(2);
    if (twice !== undefined) session.execute(removeViewport(twice, 0));
    expect(session.document.model().sheets.get(sheet.id)?.viewports).toHaveLength(1);
    session.execute(removeSheet(sheet.id));
    expect(session.state().target).toEqual(LEVEL_TARGET);
    expect(session.sheetLayouts()).toHaveLength(0);
  });

  it("gives notes, beyond lines and fills their pens and inks", () => {
    const items = sheetPdfItems([
      { kind: "line", a: vec2(0, 0), b: vec2(1, 0), style: "note", source: "a" as never },
      { kind: "line", a: vec2(0, 0), b: vec2(1, 0), style: "beyond", source: "a" as never },
      { kind: "line", a: vec2(0, 0), b: vec2(1, 0), style: "dimension", source: "a" as never },
      { kind: "line", a: vec2(0, 0), b: vec2(1, 0), style: "preview", source: "a" as never },
      {
        kind: "fill",
        ring: [vec2(0, 0), vec2(1, 0), vec2(1, 1)],
        tone: "note",
        style: "detail",
        source: "a" as never,
      },
    ]);
    // The fills are painted first; the preview is not printed.
    expect(items.map((i) => i.pen)).toEqual(["detail", "detail", "hatch", "dimension"]);
    const { lines, fills } = drawingStyle("technical");
    expect(items.map((i) => i.color)).toEqual([fills.note, lines.note, lines.beyond, lines.line]);
  });

  it("keeps unknown tools unavailable", () => {
    const session = open();
    session.activateTool("nope");
    expect(session.state().hintKey).toBe(UNAVAILABLE_HINT);
  });
});
