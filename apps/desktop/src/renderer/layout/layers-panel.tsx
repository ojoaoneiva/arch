/**
 * Layers and blocks, inside the Navigator (doc 08 §2.2: layers left the toolbar). Presentational:
 * rows and callbacks come from the container; this file holds no model logic.
 */
import { Button } from "@grafita/ui";
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface LayerRow {
  /** undefined = the default layer. */
  readonly id: string | undefined;
  readonly name: string;
  readonly visible: boolean;
  readonly locked: boolean;
  readonly current: boolean;
}

export interface BlockRow {
  readonly id: string;
  readonly name: string;
  readonly uses: number;
}

export interface LayersPanelProps {
  readonly layers: readonly LayerRow[];
  readonly blocks: readonly BlockRow[];
  readonly onSetCurrent: (id: string | undefined) => void;
  readonly onToggleVisible: (id: string) => void;
  readonly onToggleLocked: (id: string) => void;
  readonly onAddLayer: () => void;
  readonly onInsertBlock: (id: string) => void;
}

const LayerItem = ({
  row,
  props,
}: {
  readonly row: LayerRow;
  readonly props: LayersPanelProps;
}): JSX.Element => {
  const t = useTranslate();
  const { id } = row;
  return (
    <li className="app-tree-row" data-current={row.current}>
      <button
        aria-pressed={row.current}
        className="app-link-button app-layer-name"
        onClick={() => {
          props.onSetCurrent(id);
        }}
        title={t("panel.setCurrentLayer")}
        type="button"
      >
        {row.name}
      </button>
      {id === undefined ? null : (
        <span className="app-layer-toggles">
          <button
            aria-pressed={row.visible}
            className="app-link-button"
            onClick={() => {
              props.onToggleVisible(id);
            }}
            type="button"
          >
            {row.visible ? t("panel.layerShown") : t("panel.layerHidden")}
          </button>
          <button
            aria-pressed={row.locked}
            className="app-link-button"
            onClick={() => {
              props.onToggleLocked(id);
            }}
            type="button"
          >
            {row.locked ? t("panel.layerLocked") : t("panel.layerUnlocked")}
          </button>
        </span>
      )}
    </li>
  );
};

export const LayersPanel = (props: LayersPanelProps): JSX.Element => {
  const t = useTranslate();
  return (
    <ul aria-label={t("panel.layers")} className="app-tree">
      <li className="app-tree-group">
        <span className="app-tree-row app-tree-heading">
          {t("panel.layers")}
          <span className="app-tree-count">{props.layers.length}</span>
        </span>
        <ul className="app-tree">
          {props.layers.map((row) => (
            <LayerItem key={row.id ?? "default"} props={props} row={row} />
          ))}
        </ul>
        <Button onClick={props.onAddLayer} variant="secondary">
          {t("panel.newLayer")}
        </Button>
      </li>
      <li className="app-tree-group">
        <span className="app-tree-row app-tree-heading">
          {t("panel.blocks")}
          <span className="app-tree-count">{props.blocks.length}</span>
        </span>
        <ul className="app-tree">
          {props.blocks.map((block) => (
            <li className="app-tree-row" key={block.id}>
              {block.name}
              <button
                className="app-link-button app-tree-detail"
                onClick={() => {
                  props.onInsertBlock(block.id);
                }}
                type="button"
              >
                {t("panel.insertBlock")}
              </button>
            </li>
          ))}
        </ul>
      </li>
    </ul>
  );
};
