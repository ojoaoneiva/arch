/**
 * What the Navigator's row menu does (M5B.5, design "Navegador do projeto"): rename a level,
 * view or sheet in place, duplicate a view or sheet, or delete it. Each is one command (rule
 * 2); elements (cabinets, comments) are renamed in Properties, so they get none.
 */
import {
  newSheetId,
  newViewId,
  putSheet,
  putView,
  removeLevel,
  removeSheet,
  removeView,
  updateLevel,
  type Command,
  type Model,
} from "@grafita/core";
import type { TreeOpen } from "./navigator-tree.ts";

const NAME_MAX = 100;

const changed = <T extends { readonly name: string }>(
  item: T | undefined,
  next: string,
  make: (item: T) => Command,
): Command | undefined => (item === undefined || item.name === next ? undefined : make(item));

/** Rename to `name` (trimmed); undefined when it is empty, too long or unchanged. */
export const renameCommand = (model: Model, open: TreeOpen, name: string): Command | undefined => {
  const next = name.trim();
  if (next === "" || next.length > NAME_MAX) return undefined;
  if (open.kind === "level")
    return changed(model.levels.get(open.id), next, () => updateLevel(open.id, { name: next }));
  if (open.kind === "view")
    return changed(model.views.get(open.id), next, (v) => putView({ ...v, name: next }));
  if (open.kind === "sheet")
    return changed(model.sheets.get(open.id), next, (s) => putSheet({ ...s, name: next }));
  return undefined;
};

/** A copy of a view or sheet, named "<name> (cópia)" in the interface language. */
export const duplicateCommand = (
  model: Model,
  open: TreeOpen,
  copyName: (name: string) => string,
): Command | undefined => {
  if (open.kind === "view") {
    const view = model.views.get(open.id);
    return view === undefined
      ? undefined
      : putView({ ...view, id: newViewId(), name: copyName(view.name).slice(0, NAME_MAX) });
  }
  if (open.kind === "sheet") {
    const sheet = model.sheets.get(open.id);
    return sheet === undefined
      ? undefined
      : putSheet({ ...sheet, id: newSheetId(), name: copyName(sheet.name).slice(0, NAME_MAX) });
  }
  return undefined;
};

export const removeCommand = (open: TreeOpen): Command | undefined => {
  if (open.kind === "level") return removeLevel(open.id);
  if (open.kind === "view") return removeView(open.id);
  if (open.kind === "sheet") return removeSheet(open.id);
  return undefined;
};

/** Which menu entries a row has: levels show alone in 3D (M10.20), rename and delete; views and sheets also duplicate. */
export const rowActions = (
  open: TreeOpen | undefined,
): readonly ("isolate" | "rename" | "duplicate" | "remove")[] => {
  if (open === undefined || open.kind === "element") return [];
  return open.kind === "level"
    ? ["isolate", "rename", "remove"]
    : ["rename", "duplicate", "remove"];
};
