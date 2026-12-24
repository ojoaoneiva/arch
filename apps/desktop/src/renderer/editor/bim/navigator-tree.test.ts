// M5B: the Navigator's project tree, its search and its folder buttons.
import {
  createModel,
  newElementId,
  newLevelId,
  newProjectId,
  mm,
  type Element,
  type Level,
  type Model,
  type Sheet,
  type View,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import type { ViewTarget } from "../view-target.ts";
import { newPlanView, newSheet } from "./saved-views.ts";
import {
  filterTree,
  folderIds,
  projectTree,
  withoutEmpty,
  type TreeNode,
} from "./navigator-tree.ts";

const t = (key: string, values?: Readonly<Record<string, string>>): string =>
  values === undefined ? key : `${key}:${Object.values(values).join(",")}`;

const level: Level = { id: newLevelId(), name: "Térreo", elevation: mm(0) };
const cabinet: Element = {
  id: newElementId(),
  kind: "joinery",
  levelId: level.id,
  props: { name: "Balcão", modules: [{ width: 800 }, { width: 600 }] },
};
const unnamed: Element = { id: newElementId(), kind: "joinery", levelId: level.id, props: {} };

const withContent = (): Model => {
  const empty = createModel({ id: newProjectId(), name: "Casa" });
  const base: Model = { ...empty, levels: new Map([[level.id, level]]) };
  const plan: View = newPlanView(base, level.id, "electrical", t);
  const section: View = {
    ...plan,
    id: newPlanView(base, level.id, "general", t).id,
    kind: "section",
    name: "Corte A",
  };
  const sheet: Sheet = newSheet(base, plan.id, t);
  return {
    ...base,
    elements: new Map([
      [cabinet.id, cabinet],
      [unnamed.id, unnamed],
    ]),
    views: new Map([
      [plan.id, plan],
      [section.id, section],
    ]),
    sheets: new Map([[sheet.id, sheet]]),
  };
};

const tree = (model: Model): readonly TreeNode[] =>
  projectTree({
    model,
    target: { kind: "level" },
    levelId: level.id,
    selection: new Set([cabinet.id]),
    t,
    metres: (value) => value.toFixed(2),
  });

/** The row at a path of indexes (0, 1 is the second row of the first folder). */
const row = (nodes: readonly TreeNode[], ...path: number[]): TreeNode => {
  const [first = 0, ...rest] = path;
  const node = nodes[first];
  if (node === undefined) throw new Error(`no row ${String(first)}`);
  return rest.length === 0 ? node : row(node.children ?? [], ...rest);
};

const opened = (model: Model, target: ViewTarget): readonly TreeNode[] =>
  projectTree({ model, target, levelId: level.id, selection: new Set(), t, metres: String });

describe("project tree", () => {
  it("lists levels, 2D views by kind, cabinets with their modules and sheets", () => {
    const nodes = tree(withContent());
    expect(row(nodes, 0, 0)).toMatchObject({ label: "Térreo", current: true, detail: "0.00" });
    expect(row(nodes, 1).count).toBe(2);
    expect(row(nodes, 1).children?.map((f) => [f.id, f.count])).toEqual([
      ["plans", 1],
      ["sections", 1],
      ["elevations", 0],
    ]);
    expect(row(nodes, 1, 0, 0).detail).toBe("1:50");
    expect(row(nodes, 3, 0)).toMatchObject({ label: "Balcão", count: 2, current: true });
    expect(row(nodes, 3, 0, 1).label).toBe("properties.section.module:2 · 600");
    expect(row(nodes, 3, 1)).toMatchObject({ label: "toolbar.cabinet", count: 0 });
    expect(row(nodes, 4, 0).detail).toBe("A1");
  });

  it("marks the open view or sheet", () => {
    const model = withContent();
    const [view] = model.views.values();
    const [sheet] = model.sheets.values();
    if (view === undefined || sheet === undefined) throw new Error("fixture");
    const byView = opened(model, { kind: "view", id: view.id });
    expect(row(byView, 0, 0).current).toBe(false);
    expect(row(byView, 1, 0, 0).current).toBe(true);
    expect(row(opened(model, { kind: "sheet", id: sheet.id }), 4, 0).current).toBe(true);
    expect(() => row(byView, 9)).toThrow();
  });

  it("shows a details folder only when there are joinery details", () => {
    const model = withContent();
    const [view] = model.views.values();
    if (view === undefined) throw new Error("fixture");
    const details = {
      ...model,
      views: new Map([[view.id, { ...view, kind: "joinery" as const }]]),
    };
    expect(tree(details)[1]?.children?.map((f) => f.id)).toContain("details");
  });

  it("lists saved 3D views in their own folder, out of the 2D views (M5B.3)", () => {
    const model = withContent();
    const [view] = model.views.values();
    if (view === undefined) throw new Error("fixture");
    const scene = { eye: { x: 1, y: 1, z: 1 }, target: { x: 0, y: 0, z: 0 } };
    const saved = {
      ...view,
      id: "5f0e3e55-0000-4000-8000-000000000003" as typeof view.id,
      name: "Vista 3D · 01",
      kind: "3d" as const,
      scene: {
        ...scene,
        projection: "perspective" as const,
        style: "porcelain" as const,
        sun: true,
        month: 6,
        hour: 9,
      },
    };
    const nodes = tree({ ...model, views: new Map([...model.views, [saved.id, saved]]) });
    expect(row(nodes, 1).count).toBe(2);
    expect(row(nodes, 2)).toMatchObject({ id: "views3d", count: 1 });
    expect(row(nodes, 2, 0)).toMatchObject({ label: "Vista 3D · 01", icon: "cube" });
  });

  it("lists the comments by their first line, only when there are any", () => {
    const model = withContent();
    expect(tree(model).map((n) => n.id)).not.toContain("comments");
    const note: Element = {
      id: newElementId(),
      kind: "comment",
      levelId: level.id,
      props: { text: "Conferir vão\nsegunda linha" },
    };
    const odd: Element = { ...note, id: newElementId(), levelId: newLevelId(), props: {} };
    const withNotes = {
      ...model,
      elements: new Map([...model.elements, [note.id, note], [odd.id, odd]]),
    };
    expect(row(tree(withNotes), 5, 0)).toMatchObject({
      label: "Conferir vão",
      detail: "Térreo",
      open: { kind: "element", id: note.id },
    });
    expect(row(tree(withNotes), 5, 1)).toMatchObject({ label: "", detail: "" });
  });
});

describe("tree search and folders", () => {
  const nodes = tree(withContent());

  it("keeps the rows that match, with the folders leading to them, ignoring accents", () => {
    const found = filterTree(nodes, "terreo");
    expect(found.map((n) => n.id)).toEqual(["levels", "views2d"]);
    expect(filterTree(nodes, "  ")).toBe(nodes);
    expect(filterTree(nodes, "Pavimentos")).toEqual([]);
    expect(filterTree(nodes, "panel.levels")[0]).toBe(nodes[0]);
  });

  it("lists every folder and hides the empty ones", () => {
    expect(folderIds(nodes)).toContain("elevations");
    expect(folderIds(nodes)).toContain(cabinet.id);
    const shown = withoutEmpty(nodes);
    expect(folderIds(shown)).not.toContain("elevations");
    expect(withoutEmpty(tree(createModel({ id: newProjectId(), name: "Vazio" })))).toEqual([]);
  });
});
