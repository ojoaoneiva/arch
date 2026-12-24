/**
 * The pavimento tipo of the level shown (M5C.8, ADR-055): which level it repeats, if any, and
 * "Desligar da série", which copies the source's elements onto it. A source shows how many
 * levels repeat it.
 */
import { detachLevel, seriesOf, setLevelRepeats, type LevelId, type Model } from "@grafita/core";
import type { JSX } from "react";
import { sortedLevels } from "../editor/bim/levels.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PropertiesForm, type FormField } from "../layout/properties-form.tsx";
import { useEditorValue } from "./use-editor-value.ts";

const NONE = "";

/** The level the shown one repeats, chosen among the levels that repeat none. */
const repeatsField = (model: Model, levelId: LevelId): FormField => {
  const sources = sortedLevels(model).filter((l) => l.id !== levelId && l.repeats === undefined);
  return {
    key: "repeats",
    labelKey: "levels.repeats",
    kind: "select",
    value: model.levels.get(levelId)?.repeats ?? NONE,
    options: [
      { value: NONE, label: "levels.repeatsNone" },
      ...sources.map((l) => ({ value: l.id, label: l.name, literal: true })),
    ],
    section: "series",
  };
};

export const LevelSeriesPanel = ({
  session,
}: {
  readonly session: EditorSession;
}): JSX.Element | null => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const levelId = useEditorValue(session, (s) => s.levelId, session.state().levelId);
  const level = model.levels.get(levelId);
  if (level === undefined) return null;
  const repeated = seriesOf(model, levelId).length;
  const field = repeatsField(model, levelId);
  const detach = detachLevel(model, levelId);
  return (
    <>
      {repeated > 0 ? null : (
        <PropertiesForm
          fields={[field]}
          onChange={(_key, value) => {
            const source = value === NONE ? undefined : (value as LevelId);
            session.execute(setLevelRepeats(levelId, source));
          }}
        />
      )}
      {repeated > 0 ? (
        <p className="app-panel-note">{t("levels.seriesCount", { count: String(repeated) })}</p>
      ) : null}
      {detach === undefined ? null : (
        <button
          className="app-link-button"
          onClick={() => {
            session.execute(detach);
          }}
          type="button"
        >
          {t("levels.detach")}
        </button>
      )}
    </>
  );
};
