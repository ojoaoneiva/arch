/**
 * The wall's "Composição" section (design board "Parede com camadas e esquadrias"): one row per
 * layer of its type, from the left face to the right one, with the layer's material and an
 * editable thickness. Editing a layer edits the type, so every wall of that type follows
 * (doc 04 principle 1); "+ Novo tipo" on the type card makes a copy first for a single wall.
 */
import {
  putType,
  type Command,
  type Element,
  type ElementType,
  type Model,
  type TypeId,
  type WallTypeProps,
} from "@grafita/core";
import type { Field } from "./field.ts";

const withThickness = (
  type: ElementType,
  index: number,
  thickness: number,
): Command | undefined => {
  if (!(thickness > 0)) return undefined;
  const props = type.props as unknown as WallTypeProps;
  const layers = props.layers.map((layer, i) => (i === index ? { ...layer, thickness } : layer));
  return putType({ ...type, props: { ...type.props, layers } });
};

/** The layer rows of the wall's type; none when the type is gone. */
export const compositionFields = (model: Model, element: Element): Field[] => {
  const type = model.types.get(element.props["typeId"] as TypeId);
  if (type === undefined) return [];
  const { layers } = type.props as unknown as WallTypeProps;
  return layers.map((layer, index) => ({
    key: `layers.${String(index)}`,
    labelKey: `properties.layerMaterials.${layer.material}`,
    kind: "number",
    value: layer.thickness,
    section: "composition",
    sectionValues: { n: String(layers.length) },
    unit: "mm",
    command: (value) => withThickness(type, index, Number(value)),
  }));
};
