import {
  JOINERY,
  joineryWidth,
  STANDARD_TYPES,
  vec2,
  type CommandError,
  type Element,
  type JoineryProps,
  type ModelSnapshot,
  type View,
} from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { pdfSheets } from "../exchange/export-sheets.ts";
import { openEditor } from "../open-editor.ts";
import { JOINERY_HINTS } from "../tools/bim/joinery-tool.ts";
import { elementFields, fieldCommand } from "./element-fields.ts";
import { detailJoinery } from "./joinery-sheet.ts";
import { viewFields } from "./view-fields.ts";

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

const runs = (session: Session): Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === JOINERY);

const placed = (preset = "kitchen-base"): { session: Session; run: Element } => {
  const session = open();
  session.setDefaults({ joinery: preset });
  session.activateTool("cabinet");
  click(session, 0, 0);
  click(session, 0, -1000);
  const [run] = runs(session);
  if (run === undefined) throw new Error("no run");
  return { session, run };
};

const edit = (session: Session, run: Element, key: string, value: string): Element => {
  const field = elementFields(session.document.model(), run).find((f) => f.key === key);
  const command = field === undefined ? undefined : fieldCommand(run, field, value);
  if (command !== undefined) session.execute(command);
  return session.document.model().elements.get(run.id) ?? run;
};

describe("joinery in the editor (M4)", () => {
  it("places a library preset facing the second click", () => {
    const session = open();
    session.activateTool("cabinet");
    expect(session.state().hintKey).toBe(JOINERY_HINTS.place);
    session.pointerMove(vec2(10, 10), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 0, 0);
    expect(session.state().hintKey).toBe(JOINERY_HINTS.turn);
    click(session, 0, -1000);
    const [run] = runs(session);
    const props = run?.props as unknown as JoineryProps;
    expect(props.name).toBe("joinery.preset.kitchen-base");
    expect(Math.abs(props.rotation)).toBeCloseTo(Math.PI);
    session.setDefaults({ joinery: "nope" });
    click(session, 0, 0);
    click(session, 0, 1000);
    expect(runs(session)).toHaveLength(1);
    expect(session.state().scene.primitives.length).toBeGreaterThan(0);
  });

  it("edits the run's width, modules and module contents", () => {
    const { session, run } = placed();
    const widened = edit(session, run, "width", "2000");
    expect(joineryWidth(widened.props as unknown as JoineryProps)).toBe(2000);
    expect(edit(session, widened, "width", "0")).toBe(widened);
    const more = edit(session, widened, "modules", "5");
    expect((more.props as unknown as JoineryProps).modules).toHaveLength(5);
    const fewer = edit(session, more, "modules", "1");
    expect((fewer.props as unknown as JoineryProps).modules).toHaveLength(1);
    expect(edit(session, fewer, "modules", "0")).toBe(fewer);
    const sliding = edit(session, fewer, "modules.0.doors", "sliding");
    expect((sliding.props as unknown as JoineryProps).modules[0]?.doors).toBe("sliding");
    const shelves = edit(session, sliding, "modules.0.shelves", "4");
    expect((shelves.props as unknown as JoineryProps).modules[0]?.shelves).toBe(4);
    const named = edit(session, shelves, "name", "Bancada");
    expect(named.props["name"]).toBe("Bancada");
    const fields = elementFields(session.document.model(), named);
    expect(fields.find((f) => f.key === "modules.0.width")?.labelValues).toEqual({ n: "1" });
  });

  it("details a run into a view and a sheet that fits it", () => {
    const { session, run } = placed();
    const detail = detailJoinery(session.document.model(), run, t);
    expect(detail.sheet.size).toBe("A3");
    expect(session.execute(detail.command)).toBe(true);
    session.openView({ kind: "sheet", id: detail.sheet.id });
    expect(session.state().drawable).toBe(false);
    const view = [...session.document.model().views.values()][0] as View;
    expect(view.kind).toBe("joinery");
    expect(view.scale).toBe(25);
    expect(viewFields(view).map((f) => f.key)).toEqual(["name", "scale"]);
    const [layout] = session.sheetLayouts();
    expect(layout?.primitives.some((p) => p.kind === "text" && p.text === "joinery.cutList")).toBe(
      true,
    );
    expect(pdfSheets(session.sheetLayouts())[0]?.items.length).toBeGreaterThan(100);
    session.openView({ kind: "view", id: view.id });
    expect(session.state().drawable).toBe(false);
  });

  it("picks bigger paper or a smaller scale for long runs", () => {
    const { session, run } = placed("wardrobe");
    const wide = edit(session, run, "width", "6000");
    expect(detailJoinery(session.document.model(), wide, t).sheet.size).not.toBe("A3");
    const huge = edit(session, wide, "width", "40000");
    const detail = detailJoinery(session.document.model(), huge, t);
    expect(detail.sheet.size).toBe("A1");
  });
});
