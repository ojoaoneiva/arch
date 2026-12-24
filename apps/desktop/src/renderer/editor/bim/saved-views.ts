/**
 * Saved views and sheets in the navigator (M3): new plan, ceiling, section and elevation views
 * with names in the interface language, and new sheets numbered E01, E02... Views and sheets
 * are model data, created through commands (rule 2).
 */
import {
  DEFAULT_VIEW_DEPTH,
  DEFAULT_VIEW_SCALE,
  newSheetId,
  newViewId,
  putSheet,
  type Command,
  type LevelId,
  type Model,
  type Phase,
  type PlanTemplate,
  type Sheet,
  type View,
  type ViewId,
  type ViewLine,
  type Scene3d,
} from "@grafita/core";
import { nextViewportCenter } from "@grafita/views";

type Translate = (key: string, values?: Readonly<Record<string, string>>) => string;

/**
 * What the "add view" menu offers: a plan by template, the ceiling plan, or the renovation
 * plans (M5.14): "demolir" shows what exists and what goes (dashed), "construir" what exists
 * and what is new. Both are general plans filtered by phase (M2.9), so they follow the model.
 */
export const ADD_VIEW_OPTIONS = [
  "general",
  "base",
  "finishes",
  "electrical",
  "lighting",
  "ceiling",
  "demolition",
  "construction",
] as const;
export type AddViewOption = (typeof ADD_VIEW_OPTIONS)[number];

export const isAddViewOption = (value: string): value is AddViewOption =>
  (ADD_VIEW_OPTIONS as readonly string[]).includes(value);

const TEMPLATE_OF: Readonly<Record<AddViewOption, PlanTemplate>> = {
  general: "general",
  base: "base",
  finishes: "finishes",
  electrical: "electrical",
  lighting: "lighting",
  ceiling: "general",
  demolition: "general",
  construction: "general",
};

const RENOVATION_PHASES: Partial<Record<AddViewOption, readonly Phase[]>> = {
  demolition: ["existing", "demolished"],
  construction: ["existing", "new"],
};

const levelName = (model: Model, levelId: LevelId): string => model.levels.get(levelId)?.name ?? "";

const base = (levelId: LevelId, name: string): Omit<View, "kind" | "template"> => ({
  id: newViewId(),
  name,
  levelId,
  style: "technical",
  scale: DEFAULT_VIEW_SCALE,
  hidden: [],
});

export const newPlanView = (
  model: Model,
  levelId: LevelId,
  option: AddViewOption,
  t: Translate,
): View => {
  const name = `${t(`views.new.${option}`)} · ${levelName(model, levelId)}`;
  const phases = RENOVATION_PHASES[option];
  const template = TEMPLATE_OF[option];
  const kind = option === "ceiling" ? "ceiling" : "plan";
  return { ...base(levelId, name), kind, template, ...(phases === undefined ? {} : { phases }) };
};

/** Sections are lettered (Corte A, B...), elevations numbered (Vista 1, 2...). */
export const newLineView = (
  model: Model,
  kind: "section" | "elevation",
  line: ViewLine & { readonly levelId: LevelId },
  t: Translate,
): View => {
  const count = [...model.views.values()].filter((v) => v.kind === kind).length;
  const mark = kind === "section" ? String.fromCharCode(65 + (count % 26)) : String(count + 1);
  return {
    ...base(line.levelId, t(`views.new.${kind}`, { mark })),
    kind,
    template: "general",
    line: { a: line.a, b: line.b },
    depth: DEFAULT_VIEW_DEPTH,
  };
};

const sheetNumber = (model: Model): string => `E${String(model.sheets.size + 1).padStart(2, "0")}`;

/** A new A1 sheet, holding the open view when there is one. */
export const newSheet = (model: Model, view: ViewId | undefined, t: Translate): Sheet => {
  const shown = view === undefined ? undefined : model.views.get(view);
  const empty: Sheet = {
    id: newSheetId(),
    number: sheetNumber(model),
    name: shown?.name ?? t("sheets.defaultName"),
    size: "A1",
    viewports: [],
    revision: "R00",
    date: new Date().toISOString().slice(0, 10),
  };
  return shown === undefined
    ? empty
    : { ...empty, viewports: [{ view: shown.id, center: nextViewportCenter(empty) }] };
};

/** Adds a view to a sheet, placed after the ones it holds. */
export const addViewport = (sheet: Sheet, view: ViewId): Command =>
  putSheet({
    ...sheet,
    viewports: [...sheet.viewports, { view, center: nextViewportCenter(sheet) }],
  });

export const removeViewport = (sheet: Sheet, index: number): Command =>
  putSheet({ ...sheet, viewports: sheet.viewports.toSpliced(index, 1) });

/** Views by kind order (plans, ceilings, sections, elevations), then by name. */
export const sortedViews = (model: Model): readonly View[] => {
  const order = { plan: 0, ceiling: 1, section: 2, elevation: 3, joinery: 4, "3d": 5 } as const;
  return [...model.views.values()].sort(
    (a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name),
  );
};

export const sortedSheets = (model: Model): readonly Sheet[] =>
  [...model.sheets.values()].sort((a, b) => a.number.localeCompare(b.number));

/**
 * A saved 3D view (M5B.3): the camera and the settings as they are now, named Vista 3D · 01,
 * 02... It keeps the camera and sun, not a copy of the model.
 */
export const new3dView = (model: Model, levelId: LevelId, scene: Scene3d, t: Translate): View => {
  const count = [...model.views.values()].filter((v) => v.kind === "3d").length;
  const mark = String(count + 1).padStart(2, "0");
  return { ...base(levelId, t("views.new.3d", { mark })), kind: "3d", template: "general", scene };
};
