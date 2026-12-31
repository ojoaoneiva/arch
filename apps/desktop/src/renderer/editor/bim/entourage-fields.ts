/** Properties of a person (M10.27): which figure, where it faces, and the views that show it. */
import { ENTOURAGE_FIGURES, type Element, type EntourageProps, type Model } from "@grafita/core";
import type { Field } from "./field.ts";
import { numberField, selectField } from "./field-builders.ts";

const EVERY = "every";
const DEGREE = Math.PI / 180;

const facingField = (e: Element): Field => ({
  key: "rotation",
  labelKey: "figures.facing",
  kind: "number",
  value: Math.round(Number(e.props["rotation"]) / DEGREE),
  update: (value) => {
    const turn = Number(value) * DEGREE;
    return { ...e.props, rotation: Math.atan2(Math.sin(turn), Math.cos(turn)) };
  },
});

const mirroredField = (e: Element): Field => ({
  key: "mirrored",
  labelKey: "figures.mirrored",
  kind: "select",
  value: e.props["mirrored"] === true ? "yes" : "no",
  options: [
    { value: "yes", label: "properties.yes" },
    { value: "no", label: "properties.no" },
  ],
  update: (value) => ({ ...e.props, mirrored: value === "yes" }),
});

/** Every view that shows people, or a single one; only drawings that can show a person. */
const viewField = (model: Model, e: Element): Field => {
  const { onlyView } = e.props as unknown as EntourageProps;
  const views = [...model.views.values()].filter((v) => v.kind !== "joinery");
  return {
    key: "onlyView",
    labelKey: "figures.onlyView",
    kind: "select",
    value: onlyView !== undefined && model.views.has(onlyView) ? onlyView : EVERY,
    options: [
      { value: EVERY, label: "figures.everyView" },
      ...views.map((v) => ({ value: v.id, label: v.name, literal: true as const })),
    ],
    update: (value) => ({
      ...e.props,
      onlyView: value === EVERY ? undefined : value,
    }),
  };
};

export const entourageFields = (model: Model, e: Element): Field[] => [
  selectField(e, "figure", ENTOURAGE_FIGURES, "figures.person"),
  facingField(e),
  mirroredField(e),
  numberField(e, "scale"),
  numberField(e, "elevation"),
  viewField(model, e),
];
