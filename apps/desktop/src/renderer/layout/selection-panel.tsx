/** Properties of the selection (doc 08 §3): count, layer, group and block actions. */
import { Button } from "@grafita/ui";
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface LayerOption {
  readonly id: string | undefined;
  readonly name: string;
}

export interface SelectionPanelProps {
  readonly count: number;
  readonly layers: readonly LayerOption[];
  /** The selection's common layer; null when they differ. */
  readonly layerId: string | undefined | null;
  readonly canUngroup: boolean;
  readonly canExplode: boolean;
  readonly onLayer: (id: string | undefined) => void;
  readonly onGroup: () => void;
  readonly onUngroup: () => void;
  readonly onCreateBlock: () => void;
  readonly onExplode: () => void;
}

const DEFAULT = "";

export const SelectionPanel = (props: SelectionPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-selection-panel">
      <p className="app-empty">{t("panel.selected", { count: String(props.count) })}</p>
      <label className="app-field">
        <span>{t("panel.layer")}</span>
        <select
          onChange={(event) => {
            const value = event.currentTarget.value;
            props.onLayer(value === DEFAULT ? undefined : value);
          }}
          value={props.layerId === null ? "mixed" : (props.layerId ?? DEFAULT)}
        >
          {props.layerId === null ? <option value="mixed">{t("panel.mixed")}</option> : null}
          {props.layers.map((layer) => (
            <option key={layer.id ?? DEFAULT} value={layer.id ?? DEFAULT}>
              {layer.name}
            </option>
          ))}
        </select>
      </label>
      <div className="app-selection-actions">
        <Button onClick={props.onGroup} variant="secondary">
          {t("panel.group")}
        </Button>
        <Button disabled={!props.canUngroup} onClick={props.onUngroup} variant="secondary">
          {t("panel.ungroup")}
        </Button>
        <Button onClick={props.onCreateBlock} variant="secondary">
          {t("panel.createBlock")}
        </Button>
        <Button disabled={!props.canExplode} onClick={props.onExplode} variant="secondary">
          {t("panel.explode")}
        </Button>
      </div>
    </div>
  );
};
