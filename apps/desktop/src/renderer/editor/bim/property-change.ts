/**
 * An edit in the properties panel as a command, plus what new elements should start with
 * afterwards: changing a wall's type, height or alignment makes it the default for the next wall.
 */
import type { Command, Element, TypeId, WallAlignment } from "@grafita/core";
import type { BimDefaults } from "../tools/bim/bim-defaults.ts";
import { lightsCommand } from "./light-fields.ts";
import { fieldCommand, NEW_TYPE, phaseCommand, type Field } from "./element-fields.ts";

export interface PropertyChange {
  readonly command: Command | undefined;
  /** Applied only when the command succeeds. */
  readonly defaults: Partial<BimDefaults> | undefined;
}

const WALL_DEFAULTS: Readonly<Record<string, (value: string) => Partial<BimDefaults>>> = {
  typeId: (value) => ({ wallTypeId: value as TypeId }),
  height: (value) => ({ wallHeight: Number(value) }),
  alignment: (value) => ({ wallAlignment: value as WallAlignment }),
};

/** A new device symbol becomes the next one of its system; a wall edit, the next wall. */
const defaultsAfter = (
  element: Element,
  key: string,
  value: string,
): Partial<BimDefaults> | undefined => {
  if (value.startsWith(NEW_TYPE)) return undefined;
  if (element.kind === "wall") return WALL_DEFAULTS[key]?.(value);
  if (element.kind !== "device" || key !== "symbol") return undefined;
  return element.props["system"] === "lighting"
    ? { lightingSymbol: value }
    : { electricalSymbol: value };
};

/** `fields` are those of the single selected element; of several, only lights change together. */
export const propertyChange = (
  elements: readonly Element[],
  fields: readonly Field[],
  key: string,
  value: string,
): PropertyChange => {
  if (key === "phase") return { command: phaseCommand(elements, value), defaults: undefined };
  if (elements.length > 1)
    return { command: lightsCommand(elements, key, value), defaults: undefined };
  const single = elements.length === 1 ? elements[0] : undefined;
  const field = fields.find((f) => f.key === key);
  if (single === undefined || field === undefined)
    return { command: undefined, defaults: undefined };
  return {
    command: fieldCommand(single, field, value),
    defaults: defaultsAfter(single, key, value),
  };
};
