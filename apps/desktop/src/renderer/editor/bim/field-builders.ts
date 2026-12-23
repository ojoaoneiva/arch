/** Builders of the common property fields: a number, a choice, a text (doc 08). */
import type { Element } from "@grafita/core";
import type { Field } from "./field.ts";

export const numberField = (
  element: Element,
  key: string,
  labelKey = `properties.${key}`,
): Field => ({
  key,
  labelKey,
  kind: "number",
  value: Number(element.props[key]),
});

export const selectField = (
  element: Element,
  key: string,
  values: readonly string[],
  prefix: string,
): Field => ({
  key,
  labelKey: `properties.${key}`,
  kind: "select",
  value: String(element.props[key]),
  options: values.map((value) => ({ value, label: `${prefix}.${value}` })),
});

export const textField = (element: Element, key: string): Field => {
  const value = element.props[key];
  return {
    key,
    labelKey: `properties.${key}`,
    kind: "text",
    value: typeof value === "string" ? value : "",
  };
};
