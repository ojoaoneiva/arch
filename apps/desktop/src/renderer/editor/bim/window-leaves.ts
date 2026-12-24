/**
 * The window configurator in Properties (M5B.17, boards CamadasEsquadrias, JanelasDivididas and
 * JanelasTres): the leaves one by one, each with its operation and an optional width (empty:
 * it shares what the others leave), "+ Adicionar folha", and a transom (bandeira) across the
 * top. Every edit is one command on the window (rule 2); "Folhas iguais" drops the
 * configuration and goes back to `leaves` equal leaves. Pure: the panel renders it.
 */
import {
  OPENING_MAX_LEAVES,
  setElementProps,
  WINDOW_OPERATIONS,
  type Command,
  type Element,
  type WindowOperation,
  type WindowPanel,
  type WindowProps,
  type WindowTransom,
} from "@grafita/core";

export interface Leaves {
  readonly panels: readonly WindowPanel[];
  readonly transom: WindowTransom | undefined;
  /** The window lists its leaves (a configuration of its own). */
  readonly configured: boolean;
}

const DEFAULT_TRANSOM: WindowTransom = { height: 400, operation: "awning" };

const propsOf = (window: Element): WindowProps => window.props as unknown as WindowProps;

export const leavesOf = (window: Element): Leaves => {
  const p = propsOf(window);
  return {
    panels: p.panels ?? Array.from({ length: p.leaves }, () => ({ operation: p.operation })),
    transom: p.transom,
    configured: p.panels !== undefined || p.transom !== undefined,
  };
};

const isOperation = (v: string): v is WindowOperation =>
  (WINDOW_OPERATIONS as readonly string[]).includes(v);

type Props = Readonly<Record<string, unknown>>;

const without = (props: Props, keys: readonly string[]): Props =>
  Object.fromEntries(Object.entries(props).filter(([key]) => !keys.includes(key)));

/** The window's props with these leaves and transom; `leaves` follows the count. */
export const leavesProps = (
  props: Props,
  panels: readonly WindowPanel[],
  transom: WindowTransom | undefined,
): Props => {
  return {
    ...without(props, ["transom"]),
    panels,
    leaves: panels.length,
    ...(transom === undefined ? {} : { transom }),
  };
};

/** The props back to equal leaves of the window's operation. */
export const plainProps = (props: Props): Props => without(props, ["panels", "transom"]);

export const leavesCommand = (
  window: Element,
  panels: readonly WindowPanel[],
  transom: WindowTransom | undefined,
): Command => setElementProps(window.id, leavesProps(window.props, panels, transom));

export const plainCommand = (window: Element): Command =>
  setElementProps(window.id, plainProps(window.props));

/** A leaf with `key` ("operation" or "width") set from the field's text; undefined if invalid. */
export const editPanel = (
  panels: readonly WindowPanel[],
  index: number,
  key: string,
  value: string,
): readonly WindowPanel[] | undefined => {
  const panel = panels[index];
  if (panel === undefined) return undefined;
  const next = patched(panel, key, value.trim());
  return next === undefined ? undefined : panels.map((p, i) => (i === index ? next : p));
};

const patched = (panel: WindowPanel, key: string, value: string): WindowPanel | undefined => {
  if (key === "operation") return isOperation(value) ? { ...panel, operation: value } : undefined;
  if (key !== "width") return undefined;
  if (value === "") return { operation: panel.operation };
  const width = Number(value.replace(",", "."));
  return Number.isFinite(width) && width > 0 ? { ...panel, width } : undefined;
};

export const addPanel = (panels: readonly WindowPanel[]): readonly WindowPanel[] | undefined =>
  panels.length >= OPENING_MAX_LEAVES
    ? undefined
    : [...panels, { operation: panels.at(-1)?.operation ?? "fixed" }];

export const removePanel = (
  panels: readonly WindowPanel[],
  index: number,
): readonly WindowPanel[] | undefined =>
  panels.length <= 1 ? undefined : panels.filter((_, i) => i !== index);

/** The transom with `key` ("height" or "operation") set; adds the default one when absent. */
export const editTransom = (
  transom: WindowTransom | undefined,
  key: string,
  value: string,
): WindowTransom | undefined => {
  const base = transom ?? DEFAULT_TRANSOM;
  if (key === "operation") return isOperation(value) ? { ...base, operation: value } : undefined;
  const height = Number(value.replace(",", "."));
  return key === "height" && Number.isFinite(height) && height > 0
    ? { ...base, height }
    : undefined;
};

export { DEFAULT_TRANSOM };
