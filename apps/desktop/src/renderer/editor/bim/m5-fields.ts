/**
 * Properties of the elements of the V1 (M5): vão, column, footing, stair and ramp. Same
 * builders as the other kinds; registered next to them (rule 4).
 */
import {
  RAILING_INFILLS,
  COLUMN_SHAPES,
  STAIR_SHAPES,
  STRUCTURE_MATERIALS,
  TURNS,
  type Element,
  type Model,
} from "@grafita/core";
import type { Field } from "./field.ts";
import { numberField, selectField, textField } from "./field-builders.ts";

type Fields = (model: Model, element: Element) => Field[];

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
  railing: (_model, e) => [
    numberField(e, "height"),
    numberField(e, "baseOffset"),
    selectField(e, "infill", RAILING_INFILLS, "properties.railingInfills"),
  ],
  terrain: (_model, e) => [numberField(e, "interval"), numberField(e, "setback")],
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
