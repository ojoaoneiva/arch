/**
 * Properties of an imported 3D object (M4.11, M11.15): its name and height, then a material for
 * each group of triangles its file had (one per SketchUp material).
 */
import { HIDDEN_GROUP, type Element, type Model, type Object3dProps } from "@grafita/core";
import { object3dGroups } from "@grafita/views";
import type { Field } from "./field.ts";
import { numberField, textField } from "./field-builders.ts";
import { materialOptions } from "./library-fields.ts";

/** Groups listed: a block rarely has more, and the largest come first. */
const LISTED = 24;

const withMaterial = (e: Element, group: string, value: string) => {
  const { materials = {} } = e.props as unknown as Object3dProps;
  const rest = Object.fromEntries(Object.entries(materials).filter(([key]) => key !== group));
  return { ...e.props, materials: value === "" ? rest : { ...rest, [group]: value } };
};

const groupFields = (model: Model, e: Element): Field[] => {
  const props = e.props as unknown as Object3dProps;
  const options = [
    { value: "", label: "properties.groupAsImported" },
    { value: HIDDEN_GROUP, label: "properties.groupHidden" },
    ...materialOptions(model),
  ];
  return object3dGroups(model, props)
    .map((group, i) => ({ key: String(i), size: group.indices.length }))
    .sort((a, b) => b.size - a.size)
    .slice(0, LISTED)
    .map(({ key }, i) => ({
      key: `materials.${key}`,
      labelKey: "properties.groupMaterial",
      labelValues: { n: String(i + 1) },
      section: "materials",
      kind: "select",
      value: props.materials?.[key] ?? "",
      options,
      update: (value) => withMaterial(e, key, String(value)),
    }));
};

export const object3dFields = (model: Model, e: Element): Field[] => [
  textField(e, "name"),
  numberField(e, "elevation"),
  ...groupFields(model, e),
];
