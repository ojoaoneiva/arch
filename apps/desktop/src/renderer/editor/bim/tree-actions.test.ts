import { createModel, newProjectId, type Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { duplicateCommand, removeCommand, renameCommand, rowActions } from "./tree-actions.ts";
import { newPlanView, newSheet } from "./saved-views.ts";
import { addLevel, mm, newLevelId, putSheet, putView, type LevelId } from "@grafita/core";

const t = (key: string) => key;
const ctx = { newId: () => "x" } as never;

const seeded = (): { model: Model; levelId: LevelId } => {
  const levelId = newLevelId();
  let model = createModel({ id: newProjectId(), name: "Casa" });
  const apply = (c: ReturnType<typeof putView>) => {
    const r = c.apply(model, ctx);
    if (!r.ok) throw new Error(r.error.code);
    model = r.value.model;
  };
  apply(addLevel({ id: levelId, name: "Térreo", elevation: mm(0) }));
  apply(putView(newPlanView(model, levelId, "general", t)));
  apply(putSheet(newSheet(model, undefined, t)));
  return { model, levelId };
};

describe("navigator row menu (M5B.5)", () => {
  it("renames levels, views and sheets, refusing empty or unchanged names", () => {
    const { model, levelId } = seeded();
    const [view] = model.views.values();
    const [sheet] = model.sheets.values();
    if (view === undefined || sheet === undefined) throw new Error("fixture");
    const renamed = (open: Parameters<typeof renameCommand>[1], name: string) => {
      const r = renameCommand(model, open, name)?.apply(model, ctx);
      return r?.ok === true ? r.value.model : undefined;
    };
    expect(
      renamed({ kind: "level", id: levelId }, "  Pavimento tipo ")?.levels.get(levelId)?.name,
    ).toBe("Pavimento tipo");
    expect(
      renamed({ kind: "view", id: view.id }, "Planta de layout")?.views.get(view.id)?.name,
    ).toBe("Planta de layout");
    expect(renamed({ kind: "sheet", id: sheet.id }, "A01")?.sheets.get(sheet.id)?.name).toBe("A01");
    expect(renameCommand(model, { kind: "view", id: view.id }, "   ")).toBeUndefined();
    expect(renameCommand(model, { kind: "view", id: view.id }, view.name)).toBeUndefined();
  });

  it("duplicates a view as a copy and deletes it; levels only rename and delete", () => {
    const { model, levelId } = seeded();
    const [view] = model.views.values();
    if (view === undefined) throw new Error("fixture");
    const copied = duplicateCommand(
      model,
      { kind: "view", id: view.id },
      (n) => `${n} (cópia)`,
    )?.apply(model, ctx);
    if (copied?.ok !== true) throw new Error("copy");
    const names = [...copied.value.model.views.values()].map((v) => v.name);
    expect(names).toEqual([view.name, `${view.name} (cópia)`]);
    const removed = removeCommand({ kind: "view", id: view.id })?.apply(copied.value.model, ctx);
    expect(removed?.ok === true && removed.value.model.views.size).toBe(1);
    expect(rowActions({ kind: "level", id: levelId })).toEqual(["isolate", "rename", "remove"]);
    expect(rowActions(undefined)).toEqual([]);
  });
});
