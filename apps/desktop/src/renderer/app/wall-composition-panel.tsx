/**
 * Container of the wall's composition (M5B.17): reads the wall and its type, and turns each
 * edit of the layers into a command (rule 2). Layer edits make the wall's own composition;
 * "Salvar como tipo" names the new type after the current one.
 */
import type { Element, TypeId, WallLayer } from "@grafita/core";
import type { JSX } from "react";
import {
  addLayer,
  backToType,
  compositionOf,
  editLayer,
  layerPatch,
  layersCommand,
  moveLayer,
  removeLayer,
  saveAsType,
  withTotal,
} from "../editor/bim/wall-layers.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { WallComposition } from "../layout/wall-composition.tsx";
import { useEditorValue } from "./use-editor-value.ts";

interface Props {
  readonly session: EditorSession;
  readonly wall: Element;
}

const typeName = (session: EditorSession, wall: Element, t: Translate): string => {
  const name = session.state().model.types.get(wall.props["typeId"] as TypeId)?.name ?? "";
  return name.startsWith("types.") ? t(name) : name;
};

export const WallCompositionPanel = ({ session, wall }: Props): JSX.Element | null => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const composition = compositionOf(model, wall);
  if (composition === undefined) return null;
  const { layers } = composition;
  const apply = (next: readonly WallLayer[] | undefined): void => {
    if (next !== undefined) session.execute(layersCommand(wall, next));
  };
  return (
    <WallComposition
      {...composition}
      onAdd={(index) => {
        apply(addLayer(layers, index));
      }}
      onBackToType={() => {
        const command = backToType(wall);
        if (command !== undefined) session.execute(command);
      }}
      onLayer={(index, key, value) => {
        const patch = layerPatch(key, value);
        if (patch !== undefined) apply(editLayer(layers, index, patch));
      }}
      onMove={(index, delta) => {
        apply(moveLayer(layers, index, delta));
      }}
      onRemove={(index) => {
        apply(removeLayer(layers, index));
      }}
      onSaveType={() => {
        const name = t("properties.savedTypeName", { name: typeName(session, wall, t) });
        const command = saveAsType(model, wall, name);
        if (command !== undefined) session.execute(command);
      }}
      onTotal={(value) => {
        apply(withTotal(layers, Number(value.replace(",", "."))));
      }}
    />
  );
};
