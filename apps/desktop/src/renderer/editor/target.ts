/** What the editor shows (M3): the plan of a level, a saved view or a sheet. */
import type { Model, SheetId, ViewId } from "@grafita/core";

export type ViewTarget =
  | { readonly kind: "level" }
  | { readonly kind: "view"; readonly id: ViewId }
  | { readonly kind: "sheet"; readonly id: SheetId };

export const LEVEL_TARGET: ViewTarget = { kind: "level" };

/** A target whose view or sheet was deleted falls back to the level plan. */
export const resolveTarget = (model: Model, target: ViewTarget): ViewTarget => {
  if (target.kind === "view" && !model.views.has(target.id)) return LEVEL_TARGET;
  if (target.kind === "sheet" && !model.sheets.has(target.id)) return LEVEL_TARGET;
  return target;
};
