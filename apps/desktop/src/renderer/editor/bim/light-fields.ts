/**
 * The light of a luminaire in Properties (M11.6), as its box says it: lumens, temperature and
 * beam angle. An edit keeps only what differs from the symbol's own light.
 */
import {
  DEVICE,
  LIGHT_LIMITS,
  LIGHT_SHAPES,
  LIGHT_SWITCHES,
  lightColor,
  setElementProps,
  transaction,
  type Command,
  type DeviceProps,
  type Element,
  type Light,
  type LightPatch,
} from "@grafita/core";
import { lightOf } from "@grafita/views";
import type { Field } from "./field.ts";

const DEGREE = Math.PI / 180;
const PREFIX = "light.";
/** Warm to cool lamps, then the colours of an effect. */
const SWATCHES = ["#ffb46b", "#ffd6aa", "#fff1e0", "#6fc3ff", "#59d3c0", "#c59bff"] as const;

const deviceOf = (e: Element): DeviceProps => e.props as unknown as DeviceProps;

export const isLuminaire = (e: Element): boolean =>
  e.kind === DEVICE && deviceOf(e).system === "lighting";

const hex = (light: Light): string =>
  `#${lightColor(light)
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const clamped = (value: number, { min, max }: { readonly min: number; readonly max: number }) =>
  Math.min(max, Math.max(min, value));

type Edit = (value: string) => LightPatch | undefined;

const number =
  (key: keyof typeof LIGHT_LIMITS, scale = 1): Edit =>
  (raw) => {
    const value = Number(raw.replace(",", ".")) * scale;
    return Number.isFinite(value) ? { [key]: clamped(value, LIGHT_LIMITS[key]) } : undefined;
  };

const EDITS: Readonly<Record<string, Edit>> = {
  shape: (value) => ({ shape: value as Light["shape"] }),
  switch: (value) => ({ switch: value as Light["switch"] }),
  shadow: (value) => ({ shadow: value === "yes" }),
  color: (value) => ({ color: value }),
  lumens: number("lumens"),
  // A temperature takes the place of a colour.
  kelvin: (value) => {
    const patch = number("kelvin")(value);
    return patch === undefined ? undefined : { ...patch, color: undefined };
  },
  beam: number("beam"),
  softness: number("softness", 0.01),
  tilt: number("tilt"),
  range: number("range", 1000),
};

const compact = (patch: LightPatch): LightPatch | undefined => {
  const kept = Object.entries(patch).filter(([, value]) => value !== undefined);
  return kept.length === 0 ? undefined : Object.fromEntries(kept);
};

/** The device's props after an edit of its light or of where it points. */
const edited = (
  e: Element,
  key: string,
  value: string,
): Readonly<Record<string, unknown>> | undefined => {
  if (key === "turn") {
    const turn = Number(value.replace(",", ".")) * DEGREE;
    if (!Number.isFinite(turn)) return undefined;
    return { ...e.props, rotation: Math.atan2(Math.sin(turn), Math.cos(turn)) };
  }
  const patch = EDITS[key]?.(value);
  if (patch === undefined) return undefined;
  const { light, ...rest } = e.props as { light?: LightPatch };
  const next = compact({ ...light, ...patch });
  return next === undefined ? rest : { ...rest, light: next };
};

const field = (e: Element, key: string, rest: Omit<Field, "key" | "labelKey">): Field => ({
  key: `${PREFIX}${key}`,
  labelKey: `light.${key}`,
  section: "light",
  update: (value) => edited(e, key, String(value)),
  ...rest,
});

const choice = (values: readonly string[], prefix: string): Pick<Field, "options" | "kind"> => ({
  kind: "select",
  options: values.map((value) => ({ value, label: `${prefix}.${value}` })),
});

const aimFields = (e: Element, light: Light): Field[] => {
  if (light.shape === "point") return [];
  const turn = field(e, "turn", {
    kind: "number",
    unit: "°",
    value: Math.round(deviceOf(e).rotation / DEGREE),
  });
  return [
    field(e, "beam", { kind: "number", unit: "°", value: light.beam }),
    field(e, "softness", { kind: "number", unit: "%", value: Math.round(light.softness * 100) }),
    field(e, "tilt", { kind: "number", unit: "°", value: Math.round(light.tilt) }),
    ...(light.shape === "spot" ? [turn] : []),
  ];
};

export const lightFields = (e: Element): Field[] => {
  if (!isLuminaire(e)) return [];
  const light = lightOf(deviceOf(e));
  const yesNo = [
    { value: "yes", label: "properties.yes" },
    { value: "no", label: "properties.no" },
  ];
  return [
    field(e, "switch", { ...choice(LIGHT_SWITCHES, "light.switches"), value: light.switch }),
    field(e, "shape", { ...choice(LIGHT_SHAPES, "light.shapes"), value: light.shape }),
    field(e, "lumens", {
      kind: "number",
      unit: light.shape === "line" ? "lm/m" : "lm",
      value: light.lumens,
    }),
    field(e, "kelvin", { kind: "number", unit: "K", value: light.kelvin }),
    field(e, "range", { kind: "number", unit: "m", value: light.range / 1000 }),
    ...aimFields(e, light),
    field(e, "color", {
      kind: "color",
      value: hex(light),
      options: SWATCHES.map((value) => ({ value, label: value, literal: true })),
    }),
    ...(light.shape === "spot"
      ? [
          field(e, "shadow", {
            kind: "select",
            value: light.shadow ? "yes" : "no",
            options: yesNo,
          }),
        ]
      : []),
  ];
};

/** Several luminaires at once: the light of the first, to be given to all. */
export const sharedLight = (elements: readonly Element[]): Field[] => {
  const [first] = elements;
  return first !== undefined && elements.length > 1 && elements.every(isLuminaire)
    ? lightFields(first)
    : [];
};

/** One edit on every luminaire selected (a group of lights), a single undo step. */
export const lightsCommand = (
  elements: readonly Element[],
  key: string,
  value: string,
): Command | undefined => {
  if (!key.startsWith(PREFIX) || elements.length === 0 || !elements.every(isLuminaire))
    return undefined;
  const commands = elements.flatMap((e) => {
    const props = edited(e, key.slice(PREFIX.length), value);
    return props === undefined ? [] : [setElementProps(e.id, props)];
  });
  return commands.length === 0 ? undefined : transaction("device.light", commands);
};
