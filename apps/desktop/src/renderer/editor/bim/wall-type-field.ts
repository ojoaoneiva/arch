/**
 * The wall's type card (design board "Seletor dentro de Propriedades", state 5): each type
 * listed with its thickness and number of layers, and "+ Novo tipo", which copies the current
 * type under a new name and gives it to the wall in one transaction (undone as one step).
 */
import {
  newTypeId,
  putType,
  setElementProps,
  transaction,
  wallThickness,
  type Command,
  type Element,
  type ElementType,
  type Model,
  type TypeId,
  type WallTypeProps,
} from "@grafita/core";
import type { Field, FieldOption } from "./field.ts";

const option = (type: ElementType): FieldOption => {
  const props = type.props as unknown as WallTypeProps;
  return {
    value: type.id,
    label: type.name,
    literal: !type.name.startsWith("types."),
    layers: props.layers,
    detailKey: "properties.wallTypeDetail",
    detailValues: {
      thickness: String(Math.round(wallThickness(props))),
      layers: String(props.layers.length),
    },
  };
};

/** The command that copies the element's type as `name` and gives the copy to the element. */
const copyType = (model: Model, element: Element, name: string): Command | undefined => {
  const current = model.types.get(element.props["typeId"] as TypeId);
  const trimmed = name.trim();
  if (current === undefined || trimmed === "") return undefined;
  const id = newTypeId();
  return transaction("new-type", [
    putType({ ...current, id, name: trimmed }),
    setElementProps(element.id, { ...element.props, typeId: id }),
  ]);
};

export const wallTypeField = (model: Model, element: Element): Field => ({
  key: "typeId",
  labelKey: "properties.wallType",
  kind: "select",
  value: String(element.props["typeId"]),
  options: [...model.types.values()].filter((type) => type.kind === "wall").map(option),
  creates: true,
  ...(element.props["layers"] === undefined
    ? {}
    : { cardDetailKey: "properties.customComposition" }),
  create: (name) => copyType(model, element, name),
});
