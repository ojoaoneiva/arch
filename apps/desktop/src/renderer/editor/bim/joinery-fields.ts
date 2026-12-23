/**
 * Properties of a joinery run (M4.1, M4.2): the run's sizes, board and material, the number of
 * modules, then each module's width and contents. The total width rescales the modules
 * (ajuste de largura) and the module count adds or drops modules at the end.
 */
import {
  DEFAULT_JOINERY_MODULE,
  DOOR_KINDS,
  fitModules,
  JOINERY_MAX_MODULES,
  joineryWidth,
  type Element,
  type JoineryModule,
  type JoineryProps,
  type Model,
} from "@grafita/core";
import { JOINERY_MATERIALS } from "@grafita/views";
import type { Field } from "./field.ts";

type Props = Readonly<Record<string, unknown>>;

const SIZES = ["height", "depth", "elevation", "thickness", "back", "plinth", "drawerHeight"];
const MODULE_NUMBERS = ["width", "shelves", "drawers", "leaves"] as const;

const withModules = (props: JoineryProps, modules: readonly JoineryModule[]): Props => ({
  ...props,
  modules,
});

const number = (key: string, value: number, update?: Field["update"]): Field => ({
  key,
  labelKey: `joinery.field.${key}`,
  kind: "number",
  value,
  ...(update === undefined ? {} : { update }),
});

/** A new module count: the last module is repeated, or modules are dropped from the end. */
const resized = (props: JoineryProps, count: number): Props | undefined => {
  if (!Number.isInteger(count) || count < 1 || count > JOINERY_MAX_MODULES) return undefined;
  const last = props.modules.at(-1) ?? DEFAULT_JOINERY_MODULE;
  const extra = Array.from({ length: Math.max(0, count - props.modules.length) }, () => last);
  return withModules(props, [...props.modules, ...extra].slice(0, count));
};

const moduleFields = (props: JoineryProps, m: JoineryModule, i: number): Field[] => {
  const labelValues = { n: String(i + 1) };
  const set = (patch: Partial<JoineryModule>): Props =>
    withModules(props, props.modules.with(i, { ...m, ...patch }));
  const numbers = MODULE_NUMBERS.map((key) => ({
    key: `modules.${String(i)}.${key}`,
    labelKey: `joinery.module.${key}`,
    labelValues,
    kind: "number" as const,
    value: m[key],
    update: (value: number | string) => set({ [key]: Number(value) }),
  }));
  const doors: Field = {
    key: `modules.${String(i)}.doors`,
    labelKey: "joinery.module.doors",
    labelValues,
    kind: "select",
    value: m.doors,
    options: DOOR_KINDS.map((kind) => ({ value: kind, label: `joinery.doors.${kind}` })),
    update: (value) => set({ doors: value as JoineryModule["doors"] }),
  };
  return [...numbers, doors];
};

export const joineryFields = (_model: Model, e: Element): Field[] => {
  const props = e.props as unknown as JoineryProps;
  return [
    { key: "name", labelKey: "properties.name", kind: "text", value: props.name },
    number("width", joineryWidth(props), (value) =>
      Number(value) > 0 ? withModules(props, fitModules(props.modules, Number(value))) : undefined,
    ),
    ...SIZES.map((key) => number(key, Number(e.props[key]))),
    {
      key: "material",
      labelKey: "joinery.field.material",
      kind: "select",
      value: props.material,
      options: JOINERY_MATERIALS.map((id) => ({ value: id, label: `material.${id}` })),
    },
    number("modules", props.modules.length, (value) => resized(props, Number(value))),
    ...props.modules.flatMap((m, i) => moduleFields(props, m, i)),
  ];
};
