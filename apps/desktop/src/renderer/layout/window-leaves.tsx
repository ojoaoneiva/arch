/**
 * The window configurator in Properties (M5B.17, boards CamadasEsquadrias and JanelasDivididas):
 * the front preview, one row per leaf (its operation and width; empty width shares the rest),
 * "+ Adicionar folha", the transom (bandeira) with its height and operation, and "Folhas iguais"
 * to drop the configuration. Presentational: the container turns each action into a command.
 */
import { WINDOW_OPERATIONS, type WindowPanel, type WindowProps } from "@grafita/core";
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PropertiesForm, type FormField, type FormOption } from "./properties-form.tsx";
import { WindowPreview } from "./window-preview.tsx";

export interface WindowLeavesProps {
  readonly window: WindowProps;
  readonly panels: readonly WindowPanel[];
  readonly configured: boolean;
  readonly onPanel: (index: number, key: string, value: string) => void;
  readonly onAdd: () => void;
  readonly onRemove: (index: number) => void;
  readonly onTransom: (key: string, value: string) => void;
  readonly onRemoveTransom: () => void;
  readonly onPlain: () => void;
}

const OPERATIONS: readonly FormOption[] = WINDOW_OPERATIONS.map((value) => ({
  value,
  label: `properties.windowOperations.${value}`,
}));

const panelFields = (panel: WindowPanel): FormField[] => [
  {
    key: "operation",
    labelKey: "properties.leafOperation",
    kind: "select",
    value: panel.operation,
    options: OPERATIONS,
  },
  {
    key: "width",
    labelKey: "properties.leafWidth",
    kind: "text",
    value: panel.width === undefined ? "" : String(panel.width),
    unit: "mm",
  },
];

const transomFields = (transom: NonNullable<WindowProps["transom"]>): FormField[] => [
  {
    key: "height",
    labelKey: "properties.transomHeight",
    kind: "number",
    value: transom.height,
    unit: "mm",
  },
  {
    key: "operation",
    labelKey: "properties.leafOperation",
    kind: "select",
    value: transom.operation,
    options: OPERATIONS,
  },
];

const Leaf = (p: WindowLeavesProps & { readonly index: number }): JSX.Element => {
  const t = useTranslate();
  const panel = p.panels[p.index] ?? { operation: "fixed" };
  return (
    <li className="app-layer app-window-leaf">
      <div className="app-window-leaf-head">
        <span className="app-layer-name">{t("properties.leafN", { n: String(p.index + 1) })}</span>
        <button
          disabled={p.panels.length <= 1}
          onClick={() => {
            p.onRemove(p.index);
          }}
          type="button"
        >
          {t("properties.layerRemove")}
        </button>
      </div>
      <PropertiesForm
        fields={panelFields(panel)}
        onChange={(key, value) => {
          p.onPanel(p.index, key, value);
        }}
      />
    </li>
  );
};

const Transom = (p: WindowLeavesProps): JSX.Element => {
  const t = useTranslate();
  const { transom } = p.window;
  if (transom === undefined)
    return (
      <button
        className="app-layer-add"
        onClick={() => {
          p.onTransom("height", "400");
        }}
        type="button"
      >
        {t("properties.addTransom")}
      </button>
    );
  return (
    <div className="app-layer app-window-leaf">
      <div className="app-window-leaf-head">
        <span className="app-layer-name">{t("properties.transom")}</span>
        <button onClick={p.onRemoveTransom} type="button">
          {t("properties.layerRemove")}
        </button>
      </div>
      <PropertiesForm fields={transomFields(transom)} onChange={p.onTransom} />
    </div>
  );
};

export const WindowLeaves = (p: WindowLeavesProps): JSX.Element => {
  const t = useTranslate();
  const title = t("properties.section.leaves", { n: String(p.panels.length) });
  return (
    <section aria-label={title} className="app-properties-section app-composition">
      <h3 className="app-panel-heading">{title}</h3>
      {p.configured ? (
        <div className="app-layer-own">
          <button onClick={p.onPlain} type="button">
            {t("properties.plainLeaves")}
          </button>
        </div>
      ) : null}
      <WindowPreview window={p.window} />
      <Transom {...p} />
      <ol className="app-layer-list">
        {p.panels.map((_, index) => (
          <Leaf {...p} index={index} key={index} />
        ))}
      </ol>
      <button className="app-layer-add" onClick={p.onAdd} type="button">
        {t("properties.addLeaf")}
      </button>
    </section>
  );
};
