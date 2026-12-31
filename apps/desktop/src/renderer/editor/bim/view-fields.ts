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
  type ViewStyle,
} from "@grafita/core";
import { drawingStyle } from "@grafita/render2d";
import type { Field } from "./element-fields.ts";

const PEOPLE = ["style", "always", "never"] as const;

const YES_NO = [
  { value: "shown", label: "properties.shown" },
  { value: "hidden", label: "views.hiddenCategory" },
] as const;

const select = (key: string, value: string, values: readonly string[], prefix: string): Field => ({
  key,
  labelKey: `properties.view.${key}`,
  kind: "select",
  value,
  options: values.map((v) => ({ value: v, label: `${prefix}.${v}` })),
});

const categoryFields = (view: View): Field[] =>
  VIEW_CATEGORIES.filter((category) => category !== "people").map((category) => ({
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

const toggle = (key: string, on: boolean): Field => ({
  key,
  labelKey: `properties.view.${key}`,
  kind: "select",
  value: on ? "yes" : "no",
  options: [
    { value: "yes", label: "properties.yes" },
    { value: "no", label: "properties.no" },
  ],
});

const number = (key: string, value: number): Field => ({
  key,
  labelKey: `properties.view.${key}`,
  kind: "number",
  value,
});

/** Projection of a section (M10.23): a perspective sees the whole building, so has no depth. */
const projectionFields = (view: View): readonly Field[] => {
  if (!lineView(view)) return [];
  const { perspective } = view;
  const kind = perspective === undefined ? "orthographic" : "perspective";
  const field = select("projection", kind, ["orthographic", "perspective"], "views.projection");
  return [field, ...(perspective === undefined ? [number("depth", view.depth ?? 0)] : [])];
};

/** What only some styles have: a background to print, the levels below, a warning (M10.24). */
const styleFields = (view: View): readonly Field[] => {
  const painted = drawingStyle(view.style).background !== undefined;
  return [
    ...(painted ? [toggle("background", view.plainBackground !== true)] : []),
    ...(view.kind === "plan" ? [toggle("showBelow", view.showBelow === true)] : []),
  ];
};

/** People show by the view's style, or always, or never (M10.27). */
const peopleField = (view: View): Field => {
  const shown = view.people === true ? "always" : "never";
  return select("people", view.people === undefined ? "style" : shown, PEOPLE, "views.people");
};

const planLikeFields = (view: View, ink: readonly Field[]): readonly Field[] => [
  nameField(view),
  scaleField(view),
  ...(view.kind === "plan"
    ? [select("template", view.template, PLAN_TEMPLATES, "views.template")]
    : []),
  select("style", view.style, VIEW_STYLES, "views.style"),
  ...ink,
  ...styleFields(view),
  ...projectionFields(view),
  peopleField(view),
  ...categoryFields(view),
];

/** Without its background, Sálvia loses what tells the house from the ground (M10.31). */
export const viewNote = (view: View): string | undefined =>
  view.style === "sage" && view.plainBackground === true ? "views.note.sageBackground" : undefined;

/** A joinery detail draws its run whole: only its name and scale are set (M4.3). */
export const viewFields = (view: View, ink: readonly Field[] = []): readonly Field[] =>
  view.kind === "joinery" ? [nameField(view), scaleField(view)] : planLikeFields(view, ink);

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

/**
 * A style brings what its references show: Sálvia the levels below (M10.32), Brutalista the
 * perspective of its sections (M10.23). Both can be turned off again, and leave with the style
 * that brought them, unless the perspective was placed by hand.
 */
const withoutStyle = (view: View): View => {
  const untouched = view.perspective !== undefined && Object.keys(view.perspective).length === 0;
  return {
    ...view,
    ...(view.style === "sage" ? { showBelow: undefined } : {}),
    ...(view.style === "brutalist" && untouched ? { perspective: undefined } : {}),
  };
};

const withStyle = (view: View, style: ViewStyle): View => ({
  ...withoutStyle(view),
  style,
  ...(style === "sage" && view.kind === "plan" ? { showBelow: true } : {}),
  ...(style === "brutalist" && view.kind === "section" && view.perspective === undefined
    ? { perspective: {} }
    : {}),
});

type Change = (view: View, raw: string) => View | undefined;

const CHANGES: Readonly<Record<string, Change>> = {
  name: (view, raw) => (raw.trim() === "" ? undefined : { ...view, name: raw.trim() }),
  scale: (view, raw) => {
    const scale = positive(raw);
    return scale === undefined ? undefined : { ...view, scale };
  },
  template: (view, raw) => (isOneOf(PLAN_TEMPLATES, raw) ? { ...view, template: raw } : undefined),
  style: (view, raw) => (isOneOf(VIEW_STYLES, raw) ? withStyle(view, raw) : undefined),
  background: (view, raw) => ({ ...view, plainBackground: raw === "no" ? true : undefined }),
  showBelow: (view, raw) => ({ ...view, showBelow: raw === "yes" ? true : undefined }),
  people: (view, raw) => ({ ...view, people: raw === "style" ? undefined : raw === "always" }),
  projection: (view, raw) => ({
    ...view,
    perspective: raw === "perspective" ? (view.perspective ?? {}) : undefined,
  }),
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
