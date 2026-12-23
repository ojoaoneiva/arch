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
} from "@grafita/core";
import {
  FURNITURE_FAMILIES,
  furnitureFamily,
  resolveParams,
  TECHNICAL_SYMBOLS,
} from "@grafita/views";

export interface FieldOption {
  readonly value: string;
  /** An i18n key, or the user's own text when `literal`. */
  readonly label: string;
  readonly literal?: boolean;
}

export interface Field {
  readonly key: string;
  readonly labelKey: string;
  readonly kind: "number" | "select" | "text";
  readonly value: number | string;
  readonly options?: readonly FieldOption[];
  /** Number fields: where the value lives in props ("params.width" for furniture). */
  readonly path?: readonly string[];
}

const numberField = (element: Element, key: string, labelKey = `properties.${key}`): Field => ({
  key,
  labelKey,
  kind: "number",
  value: Number(element.props[key]),
});

const selectField = (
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

const textField = (element: Element, key: string): Field => {
  const value = element.props[key];
  return {
    key,
    labelKey: `properties.${key}`,
    kind: "text",
    value: typeof value === "string" ? value : "",
  };
};

const wallTypeField = (model: Model, element: Element): Field => ({
  key: "typeId",
  labelKey: "properties.wallType",
  kind: "select",
  value: String(element.props["typeId"]),
  options: [...model.types.values()]
    .filter((type) => type.kind === "wall")
    .map((type) => ({
      value: type.id,
      label: type.name,
      literal: !type.name.startsWith("types."),
    })),
});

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
      options: FURNITURE_FAMILIES.map((f) => ({ value: f.id, label: `furniture.${f.id}` })),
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

const roomFields = (_model: Model, e: Element): Field[] => [
  textField(e, "name"),
  textField(e, "number"),
  optionalNumber(e, "floorLevel", 0),
  optionalNumber(e, "ceilingHeight", 2600),
  {
    ...selectField(e, "ceilingFinish", CEILING_FINISHES, "ceiling"),
    value: typeof e.props["ceilingFinish"] === "string" ? e.props["ceilingFinish"] : "gypsum",
  },
  ...finishCodeFields(e),
];

const deviceFields = (_model: Model, e: Element): Field[] => [
  {
    key: "symbol",
    labelKey: "properties.symbol",
    kind: "select",
    value: String(e.props["symbol"]),
    options: TECHNICAL_SYMBOLS.filter((symbol) => symbol.system === e.props["system"]).map(
      (symbol) => ({ value: symbol.id, label: `symbol.${symbol.id}` }),
    ),
  },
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

const FIELDS: Readonly<Record<string, (model: Model, element: Element) => Field[]>> = {
  wall: (model, e) => [
    wallTypeField(model, e),
    numberField(e, "height"),
    numberField(e, "baseOffset"),
    selectField(e, "alignment", WALL_ALIGNMENTS, "properties.alignments"),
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
  device: deviceFields,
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
  const value = parsed(field, raw);
  if (value === undefined) return undefined;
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
