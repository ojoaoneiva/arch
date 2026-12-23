/**
 * Commands on saved views and sheets (M3.1, M3.5). Removing a view also takes it off every sheet
 * that shows it; undo puts both back. Views and sheets carry no geometry, so no element changes.
 */
import type { LevelId, SheetId, ViewId } from "../ids.ts";
import { withEntry, withoutEntry, type Model } from "../model/model.ts";
import { err, ok, type Result } from "../result.ts";
import { sheetSchema, viewSchema } from "../views/view-schemas.ts";
import type { Sheet, View } from "../views/views.ts";
import { emptyChanges } from "./changes.ts";
import type { Applied, Command, CommandError } from "./command.ts";

const invalid = (issues: readonly { readonly message: string }[]): CommandError => ({
  code: "invalid-input",
  issues: issues.map((i) => i.message),
});

const compactView = (view: View): View =>
  Object.fromEntries(Object.entries(view).filter(([, v]) => v !== undefined)) as unknown as View;

/** Adds a view, or replaces the one with the same id. */
export const putView = (view: View): Command => ({
  type: "view.put",
  apply: (model) => {
    const parsed = viewSchema.safeParse(view);
    if (!parsed.success) return err(invalid(parsed.error.issues));
    if (!model.levels.has(parsed.data.levelId)) {
      return err({ code: "level-not-found", id: parsed.data.levelId });
    }
    const before = model.views.get(view.id);
    return ok({
      model: { ...model, views: withEntry(model.views, view.id, compactView(parsed.data)) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeView(view.id) : putView(before),
    });
  },
});

/** Puts back a view and the sheets as they were before it was removed. */
const restoreView = (view: View, sheets: readonly Sheet[]): Command => ({
  type: "view.restore",
  apply: (model) => {
    let nextSheets = model.sheets;
    for (const sheet of sheets) nextSheets = withEntry(nextSheets, sheet.id, sheet);
    return ok({
      model: { ...model, views: withEntry(model.views, view.id, view), sheets: nextSheets },
      changes: emptyChanges(),
      inverse: removeView(view.id),
    });
  },
});

export const removeView = (id: ViewId): Command => ({
  type: "view.remove",
  apply: (model): Result<Applied, CommandError> => {
    const existing = model.views.get(id);
    if (existing === undefined) return err({ code: "view-not-found", id });
    const touched = [...model.sheets.values()].filter((s) =>
      s.viewports.some((v) => v.view === id),
    );
    let sheets = model.sheets;
    for (const sheet of touched) {
      const viewports = sheet.viewports.filter((v) => v.view !== id);
      sheets = withEntry(sheets, sheet.id, { ...sheet, viewports });
    }
    return ok({
      model: { ...model, views: withoutEntry(model.views, id), sheets },
      changes: emptyChanges(),
      inverse: restoreView(existing, touched),
    });
  },
});

/** Adds a sheet, or replaces the one with the same id; every viewport must show a saved view. */
export const putSheet = (sheet: Sheet): Command => ({
  type: "sheet.put",
  apply: (model) => {
    const parsed = sheetSchema.safeParse(sheet);
    if (!parsed.success) return err(invalid(parsed.error.issues));
    const missing = parsed.data.viewports.find((v) => !model.views.has(v.view));
    if (missing !== undefined) return err({ code: "view-not-found", id: missing.view });
    const before = model.sheets.get(sheet.id);
    return ok({
      model: { ...model, sheets: withEntry(model.sheets, sheet.id, parsed.data) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeSheet(sheet.id) : putSheet(before),
    });
  },
});

export const removeSheet = (id: SheetId): Command => ({
  type: "sheet.remove",
  apply: (model) => {
    const existing = model.sheets.get(id);
    if (existing === undefined) return err({ code: "sheet-not-found", id });
    return ok({
      model: { ...model, sheets: withoutEntry(model.sheets, id) },
      changes: emptyChanges(),
      inverse: putSheet(existing),
    });
  },
});

/** Whether a level is shown by a saved view (a level in use cannot be removed). */
export const levelHasViews = (model: Model, id: LevelId): boolean =>
  [...model.views.values()].some((view) => view.levelId === id);
