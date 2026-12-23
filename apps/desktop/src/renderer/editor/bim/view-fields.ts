/**
 * The properties of a saved view (M3.1, M3.2): name, template, style, scale, depth of sections
 * and the categories it hides. Each edit gives the whole new view, applied with putView (rule 2).
 * Pure, tested without React.
 */
import {
  PLAN_TEMPLATES,
  STANDARD_SCALES,
  VIEW_CATEGORIES,
  VIEW_STYLES,
  type View,
  type ViewCategory,
} from "@grafita/core";
import type { Field } from "./element-fields.ts";

const YES_NO = [
  { value: "shown", label: "properties.shown" },
  { value: "hidden", label: "properties.hidden" },
] as const;

const select = (key: string, value: string, values: readonly string[], prefix: string): Field => ({
  key,
  labelKey: `properties.view.${key}`,
  kind: "select",
  value,
  options: values.map((v) => ({ value: v, label: `${prefix}.${v}` })),
});

const categoryFields = (view: View): Field[] =>
  VIEW_CATEGORIES.map((category) => ({
    key: `hide.${category}`,
    labelKey: `views.category.${category}`,
    kind: "select",
    value: view.hidden.includes(category) ? "hidden" : "shown",
    options: YES_NO,
  }));

const lineView = (view: View): boolean => view.kind === "section" || view.kind === "elevation";

const scaleField = (view: View): Field => ({
  key: "scale",
  labelKey: "properties.view.scale",
  kind: "select",
  value: String(view.scale),
  options: STANDARD_SCALES.map((s) => ({
    value: String(s),
    label: `1:${String(s)}`,
    literal: true,
  })),
});

const nameField = (view: View): Field => ({
  key: "name",
  labelKey: "properties.view.name",
  kind: "text",
  value: view.name,
});

const planLikeFields = (view: View): readonly Field[] => [
  nameField(view),
  scaleField(view),
  ...(view.kind === "plan"
    ? [select("template", view.template, PLAN_TEMPLATES, "views.template")]
    : []),
  select("style", view.style, VIEW_STYLES, "views.style"),
  ...(lineView(view)
    ? [
        {
          key: "depth",
          labelKey: "properties.view.depth",
          kind: "number" as const,
          value: view.depth ?? 0,
        },
      ]
    : []),
  ...categoryFields(view),
];

/** A joinery detail draws its run whole: only its name and scale are set (M4.3). */
export const viewFields = (view: View): readonly Field[] =>
  view.kind === "joinery" ? [nameField(view), scaleField(view)] : planLikeFields(view);

const withHidden = (view: View, category: ViewCategory, hidden: boolean): View => {
  const others = view.hidden.filter((c) => c !== category);
  return { ...view, hidden: hidden ? [...others, category] : others };
};

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

const positive = (raw: string): number | undefined => {
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

type Change = (view: View, raw: string) => View | undefined;

const CHANGES: Readonly<Record<string, Change>> = {
  name: (view, raw) => (raw.trim() === "" ? undefined : { ...view, name: raw.trim() }),
  scale: (view, raw) => {
    const scale = positive(raw);
    return scale === undefined ? undefined : { ...view, scale };
  },
  template: (view, raw) => (isOneOf(PLAN_TEMPLATES, raw) ? { ...view, template: raw } : undefined),
  style: (view, raw) => (isOneOf(VIEW_STYLES, raw) ? { ...view, style: raw } : undefined),
  depth: (view, raw) => {
    const depth = positive(raw);
    return depth === undefined ? undefined : { ...view, depth };
  },
};

/** The view after an edit of `key`, or undefined when the value is not acceptable. */
export const viewChange = (view: View, key: string, raw: string): View | undefined => {
  if (key.startsWith("hide.")) {
    const category = key.slice("hide.".length);
    return isOneOf(VIEW_CATEGORIES, category)
      ? withHidden(view, category, raw === "hidden")
      : undefined;
  }
  return CHANGES[key]?.(view, raw);
};
