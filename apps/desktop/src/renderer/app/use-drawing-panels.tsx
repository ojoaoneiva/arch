/**
 * Container for the layer and selection panels: reads the session state, builds the panels'
 * rows and turns their callbacks into commands (rule 2). Presentation stays in layout/.
 */
import {
  createBlock,
  explodeInserts,
  groupElements,
  newLayerId,
  putLayer,
  setElementsLayer,
  ungroupElements,
  type BlockId,
  type LayerId,
} from "@grafita/core";
import type { JSX } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import {
  blockSummaries,
  layerSummaries,
  nextNumber,
  selectionCorner,
  selectionSummary,
} from "../editor/panel-model.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LayersPanel } from "../layout/layers-panel.tsx";
import { SelectionPanel } from "../layout/selection-panel.tsx";
import { useEditorValue } from "./use-editor-value.ts";

type Props = { readonly session: EditorSession };

export const LayersContainer = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const current = useEditorValue(session, (s) => s.currentLayer, undefined);
  const flip = (id: string, key: "visible" | "locked"): void => {
    const layer = model.layers.get(id as LayerId);
    if (layer !== undefined) session.execute(putLayer({ ...layer, [key]: !layer[key] }));
  };
  return (
    <LayersPanel
      blocks={blockSummaries(model)}
      layers={layerSummaries(model, current, t("panel.defaultLayer"))}
      onAddLayer={() => {
        const names = [...model.layers.values()].map((l) => l.name);
        const name = nextNumber(names, (n) => t("panel.layerName", { n: String(n) }));
        session.execute(putLayer({ id: newLayerId(), name, visible: true, locked: false }));
      }}
      onInsertBlock={(id) => {
        session.placeBlock(id as BlockId);
      }}
      onSetCurrent={(id) => {
        session.setCurrentLayer(id as LayerId | undefined);
      }}
      onToggleLocked={(id) => {
        flip(id, "locked");
      }}
      onToggleVisible={(id) => {
        flip(id, "visible");
      }}
    />
  );
};

export const SelectionContainer = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  // Separate reads: each value keeps its identity while the cursor moves (no repaint).
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const selection = useEditorValue(
    session,
    (s) => s.scene.selected,
    session.state().scene.selected,
  );
  const primitives = useEditorValue(session, (s) => s.scene.primitives, []);
  if (selection.size === 0) return <p className="app-empty">{t("panel.nothingSelected")}</p>;
  const summary = selectionSummary(model, selection);
  const ids = [...selection];
  const levelId = model.elements.get(ids[0] as never)?.levelId;
  return (
    <SelectionPanel
      canExplode={summary.inserts.length > 0}
      canUngroup={summary.grouped}
      count={summary.count}
      layerId={summary.layerId}
      layers={layerSummaries(model, undefined, t("panel.defaultLayer"))}
      onCreateBlock={() => {
        const base = selectionCorner(primitives, selection);
        if (base === undefined || levelId === undefined) return;
        const names = [...model.blocks.values()].map((b) => b.name);
        const name = nextNumber(names, (n) => t("panel.blockName", { n: String(n) }));
        session.execute(createBlock({ name, ids, base, levelId }));
      }}
      onExplode={() => session.execute(explodeInserts(summary.inserts))}
      onGroup={() => session.execute(groupElements(ids))}
      onLayer={(id) => session.execute(setElementsLayer(ids, id as LayerId | undefined))}
      onUngroup={() => session.execute(ungroupElements(ids))}
    />
  );
};
