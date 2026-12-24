/**
 * Properties of the elements of the V1 (M5): vão, column, footing, stair and ramp. Same
 * builders as the other kinds; registered next to them (rule 4).
 */
import {
  DEFAULT_PARAPET_THICKNESS,
  SCALE_BAR_DEFAULT_SCALE,
  SCALE_BAR_FORMS,
  STANDARD_SCALES,
  scaleBarMarks,
  RAILING_INFILLS,
  COLUMN_SHAPES,
  STAIR_SHAPES,
  STRUCTURE_MATERIALS,
  TURNS,
  VEGETATION_SPECIES,
  type Element,
  type Model,
} from "@grafita/core";
import type { Field } from "./field.ts";
import { numberField, selectField, textField } from "./field-builders.ts";

type Fields = (model: Model, element: Element) => Field[];

/** A number the element may not have yet: shown as `fallback` until it is set. */
const optionalNumber = (e: Element, key: string, fallback: number): Field => ({
  ...numberField(e, key),
  value: Number(e.props[key] ?? fallback),
});

/** The scale bar (M5C.11): its form, and its scale from the usual list, which sets its marks. */
const scaleBarFields: Fields = (_model, e) => [
  {
    ...selectField(e, "form", SCALE_BAR_FORMS, "properties.scaleBarForms"),
    value: e.props["form"] === "numeric" ? "numeric" : "graphic",
  },
  {
    key: "scale",
    labelKey: "properties.scale",
    kind: "select",
    value: String(Number(e.props["scale"] ?? SCALE_BAR_DEFAULT_SCALE)),
    options: STANDARD_SCALES.map((n) => ({
      value: String(n),
      label: `1:${String(n)}`,
      literal: true,
    })),
    update: (value) => ({ ...e.props, scale: Number(value), marks: scaleBarMarks(Number(value)) }),
  },
];

export const M5_FIELDS: Readonly<Record<string, Fields>> = {
  opening: (_model, e) => [
    numberField(e, "width"),
    numberField(e, "height"),
    numberField(e, "sill"),
  ],
  column: (_model, e) => [
    selectField(e, "shape", COLUMN_SHAPES, "properties.columnShapes"),
    numberField(e, "width"),
    ...(e.props["shape"] === "circle" ? [] : [numberField(e, "depth")]),
    numberField(e, "height"),
    numberField(e, "baseOffset"),
    selectField(e, "material", STRUCTURE_MATERIALS, "properties.structureMaterials"),
  ],
  foundation: (_model, e) => [
    numberField(e, "width"),
    numberField(e, "depth"),
    numberField(e, "thickness"),
    numberField(e, "top"),
  ],
  stair: (_model, e) => [
    selectField(e, "shape", STAIR_SHAPES, "properties.stairShapes"),
    ...(e.props["shape"] === "straight" ? [] : [selectField(e, "turn", TURNS, "properties.turns")]),
    numberField(e, "width"),
    numberField(e, "risers"),
    numberField(e, "riserHeight"),
    numberField(e, "tread"),
  ],
  ramp: (_model, e) => [numberField(e, "width"), numberField(e, "rise")],
  elevator: (_model, e) => [
    numberField(e, "width"),
    numberField(e, "depth"),
    numberField(e, "wall", "properties.shaftWall"),
    numberField(e, "doorWidth"),
    numberField(e, "doorHeight"),
    numberField(e, "height"),
  ],
  slab: (_model, e) => [
    numberField(e, "thickness"),
    numberField(e, "offset"),
    optionalNumber(e, "parapet", 0),
    optionalNumber(e, "parapetThickness", DEFAULT_PARAPET_THICKNESS),
  ],
  railing: (_model, e) => [
    numberField(e, "height"),
    numberField(e, "baseOffset"),
    selectField(e, "infill", RAILING_INFILLS, "properties.railingInfills"),
  ],
  "scale-bar": scaleBarFields,
  terrain: (_model, e) => [numberField(e, "interval"), numberField(e, "setback")],
  vegetation: (_model, e) => [
    selectField(e, "species", VEGETATION_SPECIES, "properties.vegetationSpecies"),
    numberField(e, "height"),
    numberField(e, "canopy"),
    numberField(e, "seed"),
    numberField(e, "baseOffset"),
  ],
  "grid-axis": (_model, e) => [textField(e, "label")],
  "level-mark": (_model, e) => [numberField(e, "level")],
  comment: (_model, e) => [
    textField(e, "text"),
    {
      ...selectField(e, "hidden", ["false", "true"], "properties.commentHidden"),
      update: (value) => ({ ...e.props, hidden: value === "true" }),
    },
  ],
};
