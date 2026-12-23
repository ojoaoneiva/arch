/**
 * The open views as tabs (M5B.20, design board "6 · Janelas e vistas"): every view or sheet
 * that opens gets a tab after the others; a tab closes, and the tabs can be put in another
 * order. Interface state only (rule 1): a tab is the key of a ViewTarget, never model data.
 */
import type { Model, SheetId, ViewId } from "@grafita/core";
import { LEVEL_TARGET, resolveTarget, type ViewTarget } from "./view-target.ts";

export type TabKey = string;

export const tabKey = (target: ViewTarget): TabKey =>
  target.kind === "level" ? "level" : `${target.kind}:${target.id}`;

export const tabTarget = (key: TabKey): ViewTarget => {
  const [kind, id = ""] = key.split(":");
  if (kind === "view") return { kind: "view", id: id as ViewId };
  if (kind === "sheet") return { kind: "sheet", id: id as SheetId };
  return LEVEL_TARGET;
};

/** The list with `key` in it, added at the end when it is new. */
export const withTab = (tabs: readonly TabKey[], key: TabKey): readonly TabKey[] =>
  tabs.includes(key) ? tabs : [...tabs, key];

export interface Closed {
  readonly tabs: readonly TabKey[];
  /** The tab to show when the one shown was closed: its right neighbour, else its left. */
  readonly next: TabKey | undefined;
}

/** Closes `key`; the last tab never goes, so the plan stays open. */
export const closeTab = (tabs: readonly TabKey[], key: TabKey, active: TabKey): Closed => {
  const at = tabs.indexOf(key);
  if (at < 0) return { tabs, next: undefined };
  const rest = tabs.filter((k) => k !== key);
  if (rest.length === 0) return { tabs: ["level"], next: key === "level" ? undefined : "level" };
  if (key !== active) return { tabs: rest, next: undefined };
  return { tabs: rest, next: rest[Math.min(at, rest.length - 1)] };
};

/** Moves `key` to `index` (the place it takes among the others). */
export const moveTab = (tabs: readonly TabKey[], key: TabKey, index: number): readonly TabKey[] => {
  if (!tabs.includes(key)) return tabs;
  const rest = tabs.filter((k) => k !== key);
  const at = Math.max(0, Math.min(index, rest.length));
  return [...rest.slice(0, at), key, ...rest.slice(at)];
};

/** Drops the tabs of views and sheets the model no longer has (undo, delete). */
export const liveTabs = (tabs: readonly TabKey[], model: Model): readonly TabKey[] => {
  const live = tabs.filter(
    (key) => resolveTarget(model, tabTarget(key)).kind !== "level" || key === "level",
  );
  return live.length === tabs.length ? tabs : live;
};
