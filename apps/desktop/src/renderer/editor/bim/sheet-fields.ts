/**
 * The properties of a sheet (M3.5): number, name, size, revision, date and the views it holds
 * with their place on the paper; and the project data printed in every title block. Each edit
 * gives the whole new sheet or project data, applied through a command (rule 2). Pure.
 */
import {
  EMPTY_PROJECT_INFO,
  nextRevisionCode,
  SHEET_MAX_REVISIONS,
  SHEET_SIZES,
  type Model,
  type ProjectInfo,
  type Sheet,
  type ViewId,
} from "@grafita/core";
import { nextViewportCenter } from "@grafita/views";
import type { Field } from "./element-fields.ts";

const REMOVE = "";
const SIZES = Object.keys(SHEET_SIZES) as (keyof typeof SHEET_SIZES)[];
const TEXT_KEYS = ["number", "name", "revision", "date"] as const;
const INFO_KEYS = [
  "stage",
  "client",
  "address",
  "responsible",
  "registration",
  "designer",
  "office",
] as const;

const text = (key: string, labelKey: string, value: string): Field => ({
  key,
  labelKey,
  kind: "text",
  value,
});

const viewOptions = (model: Model): Field["options"] =>
  [...model.views.values()].map((v) => ({ value: v.id, label: v.name, literal: true }));

const viewportFields = (model: Model, sheet: Sheet): Field[] =>
  sheet.viewports.flatMap((viewport, i) => [
    {
      key: `viewport.${String(i)}.view`,
      labelKey: "properties.sheet.viewport",
      kind: "select" as const,
      value: viewport.view,
      options: [{ value: REMOVE, label: "properties.sheet.remove" }, ...(viewOptions(model) ?? [])],
    },
    {
      key: `viewport.${String(i)}.x`,
      labelKey: "properties.sheet.x",
      kind: "number" as const,
      value: Math.round(viewport.center.x),
    },
    {
      key: `viewport.${String(i)}.y`,
      labelKey: "properties.sheet.y",
      kind: "number" as const,
      value: Math.round(viewport.center.y),
    },
  ]);

export const sheetFields = (model: Model, sheet: Sheet): readonly Field[] => [
  ...TEXT_KEYS.map((key) => text(key, `properties.sheet.${key}`, sheet[key])),
  {
    key: "size",
    labelKey: "properties.sheet.size",
    kind: "select",
    value: sheet.size,
    options: SIZES.map((size) => ({ value: size, label: size, literal: true })),
  },
  text("issueRevision", "properties.sheet.issueRevision", ""),
  ...viewportFields(model, sheet),
  {
    key: "add",
    labelKey: "properties.sheet.add",
    kind: "select",
    value: REMOVE,
    options: [{ value: REMOVE, label: "properties.sheet.choose" }, ...(viewOptions(model) ?? [])],
  },
];

const viewportChange = (sheet: Sheet, key: string, raw: string): Sheet | undefined => {
  const [, index, part] = key.split(".");
  const i = Number(index);
  const viewport = sheet.viewports[i];
  if (viewport === undefined) return undefined;
  if (part === "view") {
    const viewports =
      raw === REMOVE
        ? sheet.viewports.toSpliced(i, 1)
        : sheet.viewports.with(i, { ...viewport, view: raw as ViewId });
    return { ...sheet, viewports };
  }
  const value = Number(raw.replace(",", "."));
  if (!Number.isFinite(value) || (part !== "x" && part !== "y")) return undefined;
  const center = { ...viewport.center, [part]: value };
  return { ...sheet, viewports: sheet.viewports.with(i, { ...viewport, center }) };
};

/**
 * Issuing a revision (M5.6): what changed, typed in Properties, goes to the sheet's revision
 * list under the next code (R00 → R01) with the sheet's date, and that code becomes current.
 */
const issued = (sheet: Sheet, description: string): Sheet | undefined => {
  const revisions = sheet.revisions ?? [];
  if (description === "" || revisions.length >= SHEET_MAX_REVISIONS) return undefined;
  const code = nextRevisionCode(sheet.revision);
  return {
    ...sheet,
    revision: code,
    revisions: [...revisions, { code, date: sheet.date, description }],
  };
};

const isSize = (raw: string): raw is keyof typeof SHEET_SIZES => raw in SHEET_SIZES;

/** The sheet after an edit of `key`, or undefined when nothing changes. */
export const sheetChange = (sheet: Sheet, key: string, raw: string): Sheet | undefined => {
  if (key.startsWith("viewport.")) return viewportChange(sheet, key, raw);
  if (key === "add") {
    if (raw === REMOVE) return undefined;
    const viewport = { view: raw as ViewId, center: nextViewportCenter(sheet) };
    return { ...sheet, viewports: [...sheet.viewports, viewport] };
  }
  if (key === "size") return isSize(raw) ? { ...sheet, size: raw } : undefined;
  if (key === "issueRevision") return issued(sheet, raw.trim());
  const textKey = TEXT_KEYS.find((k) => k === key);
  return textKey === undefined ? undefined : { ...sheet, [textKey]: raw.trim() };
};

export const infoFields = (info: ProjectInfo | undefined): readonly Field[] =>
  INFO_KEYS.map((key) =>
    text(`info.${key}`, `titleBlock.${key}`, (info ?? EMPTY_PROJECT_INFO)[key]),
  );

export const infoChange = (
  info: ProjectInfo | undefined,
  key: string,
  raw: string,
): ProjectInfo | undefined => {
  const field = INFO_KEYS.find((k) => `info.${k}` === key);
  return field === undefined ? undefined : { ...(info ?? EMPTY_PROJECT_INFO), [field]: raw.trim() };
};
