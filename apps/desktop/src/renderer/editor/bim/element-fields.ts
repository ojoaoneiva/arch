/**
 * The properties panel of building elements (doc 08): which fields each kind shows and the
 * command each edit becomes (rule 2). Registered per kind, no switch (rule 4). Pure, so it is
 * tested without React; the panel only renders the fields.
 */
import {
  CEILING_FINISHES,
  DOOR_OPERATIONS,
  FINISH_KINDS,
  VOLTAGES,
  HINGES,
  OPENING_SIDES,
  PHASES,
  setElementProps,
  setElementsPhase,
  WALL_ALIGNMENTS,
  WINDOW_OPERATIONS,
  type Command,
  type Element,
  type Model,
  type Phase,
  type Vec2,
  vec2,
} from "@grafita/core";
import {
  FINISH_MATERIALS,
  type MaterialGroup,
  FURNITURE_FAMILIES,
  furnitureFamily,
  resolveParams,
  TECHNICAL_SYMBOLS,
} from "@grafita/views";
import type { Field, FieldOption } from "./field.ts";
import { joineryFields } from "./joinery-fields.ts";
import { numberField, selectField, textField } from "./field-builders.ts";
import { M5_FIELDS } from "./m5-fields.ts";
import { wallTypeField } from "./wall-type-field.ts";

export type { Field, FieldOption } from "./field.ts";

/** The value a type picker sends for "+ Novo tipo", followed by the new type's name. */
export const NEW_TYPE = "+new:";

const surfaceFields = (_model: Model, e: Element): Field[] => [
  numberField(e, "thickness"),
  numberField(e, "offset"),
];

const furnitureFields = (_model: Model, e: Element): Field[] => {
  const family = furnitureFamily(String(e.props["family"]));
  const params =
    family === undefined
      ? {}
      : resolveParams(family, (e.props["params"] ?? {}) as Readonly<Record<string, number>>);
  return [
    {
      key: "family",
      labelKey: "properties.family",
      kind: "select",
      value: String(e.props["family"]),
      options: FURNITURE_FAMILIES.map((f) => ({
        value: f.id,
        label: `furniture.${f.id}`,
        group: `furniture.groups.${f.group}`,
      })),
    },
    ...Object.entries(params).map(([key, value]) => ({
      key: `params.${key}`,
      labelKey: `furniture.param.${key}`,
      kind: "number" as const,
      value,
      path: ["params", key],
    })),
    numberField(e, "elevation"),
  ];
};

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

/** Library finishes in blocks (Pisos, Paredes), as the furniture list (M5B.21). */
export const materialOptions = (group?: MaterialGroup): FieldOption[] =>
  FINISH_MATERIALS.filter((m) => group === undefined || m.group === group).map((m) => ({
    value: m.id,
    label: `materials.${m.id}`,
    group: `materials.group.${m.group}`,
  }));

const materialField = (e: Element, key: string, group: MaterialGroup): Field => ({
  key,
  labelKey: `properties.${key}`,
  kind: "select",
  value: typeof e.props[key] === "string" ? e.props[key] : "",
  options: [{ value: "", label: "materials.none" }, ...materialOptions(group)],
});

const roomFields = (_model: Model, e: Element): Field[] => [
  textField(e, "name"),
  textField(e, "number"),
  optionalNumber(e, "floorLevel", 0),
  optionalNumber(e, "ceilingHeight", 2600),
  {
    ...selectField(e, "ceilingFinish", CEILING_FINISHES, "ceiling"),
    value: typeof e.props["ceilingFinish"] === "string" ? e.props["ceilingFinish"] : "gypsum",
  },
  materialField(e, "floorMaterial", "floor"),
  materialField(e, "wallMaterial", "wall"),
  ...finishCodeFields(e),
];

const symbolOf = (e: Element): Field => ({
  key: "symbol",
  labelKey: "properties.symbol",
  kind: "select",
  value: String(e.props["symbol"]),
  options: TECHNICAL_SYMBOLS.filter((symbol) => symbol.system === e.props["system"]).map(
    (symbol) => ({ value: symbol.id, label: `symbol.${symbol.id}` }),
  ),
});

/** A finish tag (block Revestimento): its code, written inside, and the specification. */
const finishTagFields = (e: Element): Field[] => [
  symbolOf(e),
  { ...textField(e, "circuit"), labelKey: "properties.finishCode" },
  { ...textField(e, "note"), labelKey: "properties.finishSpec" },
];

const deviceFields = (_model: Model, e: Element): Field[] =>
  e.props["system"] === "finish" ? finishTagFields(e) : electricalFields(e);

const electricalFields = (e: Element): Field[] => [
  symbolOf(e),
  numberField(e, "height"),
  textField(e, "circuit"),
  {
    key: "voltage",
    labelKey: "properties.voltage",
    kind: "select",
    value: typeof e.props["voltage"] === "number" ? e.props["voltage"] : VOLTAGES[0],
    options: VOLTAGES.map((v) => ({ value: String(v), label: `${String(v)} V`, literal: true })),
  },
  textField(e, "note"),
];

const pointField = (e: Element, end: "start" | "end", axis: "x" | "y"): Field => {
  const point = e.props[end] as Vec2;
  return {
    key: `${end}.${axis}`,
    labelKey: `properties.${end}${axis.toUpperCase()}`,
    kind: "number",
    value: Math.round(point[axis]),
    path: [end, axis],
  };
};

/** The wall's length; a new length moves its end along the wall (the start stays). */
const lengthField = (e: Element): Field => {
  const start = e.props["start"] as Vec2;
  const end = e.props["end"] as Vec2;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  return {
    key: "length",
    labelKey: "properties.length",
    kind: "number",
    value: Math.round(length),
    update: (value) => {
      const next = Number(value);
      if (!(next > 0) || length === 0) return undefined;
      const k = next / length;
      return {
        ...e.props,
        end: vec2(start.x + (end.x - start.x) * k, start.y + (end.y - start.y) * k),
      };
    },
  };
};

const FIELDS: Readonly<Record<string, (model: Model, element: Element) => Field[]>> = {
  wall: (model, e) => [
    wallTypeField(model, e),
    lengthField(e),
    numberField(e, "height"),
    numberField(e, "baseOffset"),
    selectField(e, "alignment", WALL_ALIGNMENTS, "properties.alignments"),
    pointField(e, "start", "x"),
    pointField(e, "start", "y"),
    pointField(e, "end", "x"),
    pointField(e, "end", "y"),
  ],
  door: (_model, e) => [
    numberField(e, "width"),
    numberField(e, "height"),
    selectField(e, "operation", DOOR_OPERATIONS, "properties.doorOperations"),
    selectField(e, "side", OPENING_SIDES, "properties.sides"),
    selectField(e, "hinge", HINGES, "properties.hinges"),
  ],
  window: (_model, e) => [
    numberField(e, "width"),
    numberField(e, "height"),
    numberField(e, "sill"),
    selectField(e, "operation", WINDOW_OPERATIONS, "properties.windowOperations"),
    numberField(e, "leaves"),
  ],
  slab: surfaceFields,
  floor: surfaceFields,
  ceiling: surfaceFields,
  room: roomFields,
  furniture: furnitureFields,
  object3d: (_model, e) => [textField(e, "name"), numberField(e, "elevation")],
  device: deviceFields,
  joinery: joineryFields,
  ...M5_FIELDS,
};

/** The fields of one element; none for kinds without building properties. */
export const elementFields = (model: Model, element: Element): readonly Field[] =>
  FIELDS[element.kind]?.(model, element) ?? [];

const parsed = (field: Field, raw: string): number | string | undefined => {
  if (field.kind === "text" || (field.kind === "select" && typeof field.value === "string"))
    return raw;
  const value = Number(raw.replace(",", "."));
  return Number.isFinite(value) ? value : undefined;
};

/** The command that applies an edit of `field`, or undefined when the text is not a number. */
export const fieldCommand = (element: Element, field: Field, raw: string): Command | undefined => {
  if (raw.startsWith(NEW_TYPE)) return field.create?.(raw.slice(NEW_TYPE.length));
  const value = parsed(field, raw);
  if (value === undefined) return undefined;
  return propsCommand(element, field, value);
};

/** An edit of the element's own props, nested ("params.width") or whole (a run's width). */
const propsCommand = (
  element: Element,
  field: Field,
  value: number | string,
): Command | undefined => {
  if (field.update !== undefined) {
    const props = field.update(value);
    return props === undefined ? undefined : setElementProps(element.id, props);
  }
  const [first, second] = field.path ?? [field.key];
  if (first !== undefined && second !== undefined) {
    const nested = (element.props[first] ?? {}) as Readonly<Record<string, unknown>>;
    return setElementProps(element.id, {
      ...element.props,
      [first]: { ...nested, [second]: value },
    });
  }
  return setElementProps(element.id, { ...element.props, [field.key]: value });
};

export const PHASE_OPTIONS: readonly FieldOption[] = PHASES.map((phase) => ({
  value: phase,
  label: `properties.phases.${phase}`,
}));

/** The phase shared by the selection, or undefined when they differ. */
export const commonPhase = (elements: readonly Element[]): Phase | undefined => {
  const phases = new Set(elements.map((e) => e.phase ?? "new"));
  return phases.size === 1 ? [...phases][0] : undefined;
};

export const phaseCommand = (elements: readonly Element[], phase: string): Command | undefined =>
  (PHASES as readonly string[]).includes(phase)
    ? setElementsPhase(
        elements.map((e) => e.id),
        phase as Phase,
      )
    : undefined;
