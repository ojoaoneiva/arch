/**
 * The title of what the editor shows (M3): the level plan ("Planta baixa · Térreo"), a saved
 * view's name or the sheet's number and name. Feeds the view tab and the title bar.
 */
import type { EditorSession, EditorState } from "../editor/editor-session.ts";
import type { Translate } from "../i18n/i18n-context.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export const shownTitle = (state: EditorState, t: Translate): string => {
  const { model, target, levelId } = state;
  if (target.kind === "view") return model.views.get(target.id)?.name ?? "";
  if (target.kind === "sheet") {
    const sheet = model.sheets.get(target.id);
    return sheet === undefined ? "" : `${sheet.number} · ${sheet.name}`;
  }
  const level = model.levels.get(levelId)?.name;
  return level === undefined ? t("views.groundPlan") : t("views.levelPlan", { level });
};

export const useShownTitle = (session: EditorSession | undefined, t: Translate): string =>
  useEditorValue(session, (state) => shownTitle(state, t), t("views.groundPlan"));
