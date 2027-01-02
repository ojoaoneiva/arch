/**
 * Properties of a pool (M11.12): its basin, then its water as in the programs architects render
 * with: a ready look, and what was changed from it.
 */
import {
  WATER_LIMITS,
  WATER_PRESETS,
  waterOf,
  type Element,
  type Model,
  type PoolProps,
  type Water,
  type WaterPatch,
} from "@grafita/core";
import type { Field } from "./field.ts";
import { numberField } from "./field-builders.ts";
import { materialOptions } from "./library-fields.ts";

const SWATCHES = ["#2f8fc0", "#2fb5b0", "#8fd3dd", "#1d5c7a", "#3c4f38", "#10181b"] as const;

const poolOf = (e: Element): PoolProps => e.props as unknown as PoolProps;

const watered = (e: Element, patch: WaterPatch) => ({
  ...e.props,
  water: { ...poolOf(e).water, ...patch },
});

/** A number of the water, shown in `unit` (`scale` of its own units each). */
const waterNumber = (
  e: Element,
  key: keyof typeof WATER_LIMITS,
  { unit, scale }: { readonly unit: string; readonly scale: number },
): Field => {
  const { min, max } = WATER_LIMITS[key];
  return {
    key: `water.${key}`,
    labelKey: `water.${key}`,
    section: "water",
    kind: "number",
    unit,
    value: Number((waterOf(poolOf(e).water)[key] / scale).toFixed(2)),
    update: (raw) => {
      const value = Number(String(raw).replace(",", ".")) * scale;
      if (!Number.isFinite(value)) return undefined;
      return watered(e, { [key]: Math.min(max, Math.max(min, value)) });
    },
  };
};

const PERCENT = { unit: "%", scale: 0.01 };
const METRES = { unit: "m", scale: 1000 };
const MILLIMETRES = { unit: "mm", scale: 1 };

const waterFields = (e: Element, water: Water): Field[] => [
  {
    key: "water.preset",
    labelKey: "water.preset",
    section: "water",
    kind: "select",
    value: poolOf(e).water?.preset ?? "blue",
    options: WATER_PRESETS.map((value) => ({ value, label: `water.presets.${value}` })),
    // Another look starts from its own numbers.
    update: (value) => ({ ...e.props, water: { preset: value } }),
  },
  {
    key: "water.color",
    labelKey: "water.color",
    section: "water",
    kind: "color",
    value: water.color,
    options: SWATCHES.map((value) => ({ value, label: value, literal: true })),
    update: (value) => watered(e, { color: String(value) }),
  },
  waterNumber(e, "clarity", METRES),
  waterNumber(e, "turbulence", PERCENT),
  waterNumber(e, "waveSize", MILLIMETRES),
  waterNumber(e, "speed", PERCENT),
  waterNumber(e, "reflection", PERCENT),
  waterNumber(e, "caustics", PERCENT),
];

const materialField = (model: Model, e: Element, key: "lining" | "copingMaterial"): Field => ({
  key,
  labelKey: `properties.${key}`,
  kind: "select",
  value: poolOf(e)[key] ?? "",
  options: [{ value: "", label: "properties.poolPlain" }, ...materialOptions(model)],
  update: (value) => ({ ...e.props, [key]: value === "" ? undefined : value }),
});

export const poolFields = (model: Model, e: Element): Field[] => [
  numberField(e, "depth"),
  numberField(e, "waterLevel"),
  numberField(e, "offset"),
  numberField(e, "coping"),
  materialField(model, e, "copingMaterial"),
  materialField(model, e, "lining"),
  ...waterFields(e, waterOf(poolOf(e).water)),
];
