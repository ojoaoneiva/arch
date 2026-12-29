/** The room's fields in the Properties panel: identity, levels, wet area and finishes. */
import { CEILING_FINISHES, FINISH_KINDS, type Element, type Model } from "@grafita/core";
import type { MaterialGroup } from "@grafita/views";
import type { Field } from "./field.ts";
import { selectField, textField } from "./field-builders.ts";
import { materialOptions } from "./library-fields.ts";

/** A number that may be absent from props: the fallback is shown until it is set. */
const optionalNumber = (e: Element, key: string, fallback: number): Field => ({
  key,
  labelKey: `properties.${key}`,
  kind: "number",
  value: typeof e.props[key] === "number" ? e.props[key] : fallback,
});

const finishCodeFields = (e: Element): Field[] => {
  const codes = (e.props["finishes"] ?? {}) as Readonly<Record<string, unknown>>;
  return FINISH_KINDS.map((kind) => {
    const code = codes[kind];
    return {
      key: `finishes.${kind}`,
      labelKey: `properties.finishes.${kind}`,
      kind: "text" as const,
      value: typeof code === "string" ? code : "",
      path: ["finishes", kind],
    };
  });
};

const materialField = (model: Model, e: Element, key: string, group: MaterialGroup): Field => ({
  key,
  labelKey: `properties.${key}`,
  kind: "select",
  value: typeof e.props[key] === "string" ? e.props[key] : "",
  options: [{ value: "", label: "materials.none" }, ...materialOptions(model, group)],
});

/** Automatic (the name decides), yes or no: whether the plan draws the floor's tiles (M10.3). */
const wetAreaField = (e: Element): Field => ({
  key: "wetArea",
  labelKey: "properties.wetArea",
  kind: "select",
  value: typeof e.props["wetArea"] === "boolean" ? String(e.props["wetArea"]) : "",
  options: ["", "true", "false"].map((value) => ({
    value,
    label: `properties.wetAreas.${value === "" ? "auto" : value}`,
  })),
  update: (value) => ({
    ...e.props,
    wetArea: value === "" ? undefined : value === "true",
  }),
});

export const roomFields = (model: Model, e: Element): Field[] => [
  textField(e, "name"),
  textField(e, "number"),
  optionalNumber(e, "floorLevel", 0),
  optionalNumber(e, "ceilingHeight", 2600),
  {
    ...selectField(e, "ceilingFinish", CEILING_FINISHES, "ceiling"),
    value: typeof e.props["ceilingFinish"] === "string" ? e.props["ceilingFinish"] : "gypsum",
  },
  wetAreaField(e),
  materialField(model, e, "floorMaterial", "floor"),
  materialField(model, e, "wallMaterial", "wall"),
  materialField(model, e, "ceilingMaterial", "wall"),
  ...finishCodeFields(e),
];
