/**
 * What is the 3D view's own in Properties (M11.2, M11.3): the cut plane and the elements it
 * hides, while the 3D view is on screen; the cut plane alone while it is selected.
 */
import { putView, type SceneCut, type ViewLine } from "@grafita/core";
import { cutRange, type Bounds } from "@grafita/render3d";
import type { JSX } from "react";
import { newLineView } from "../editor/bim/saved-views.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { cutEdited, cutToggle } from "../editor/scene-state.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { CutSection } from "../layout/cut-section.tsx";
import { PanelHeader } from "../layout/panel-header.tsx";
import { HiddenRowContainer } from "./conceal-containers.tsx";
import { useEditorValue } from "./use-editor-value.ts";

type Props = { readonly session: EditorSession };

/** How far the section line reaches past the model on each side, in millimetres. */
const REACH = 1000;

/**
 * The section line of a vertical cut. A section looks to the left of a → b: a longitudinal
 * cut keeps larger y, so its line runs towards +x (whose left is +y); a transversal cut keeps
 * larger x, so its line runs towards -y (whose left is +x). The other side kept is the line
 * the other way round. A horizontal cut is a plan, not a section: none.
 */
export const sectionLine = (cut: SceneCut, { min, max }: Bounds): ViewLine | undefined => {
  if (cut.direction === "horizontal") return undefined;
  const [a, b] =
    cut.direction === "longitudinal"
      ? [
          { x: min.x - REACH, y: cut.position },
          { x: max.x + REACH, y: cut.position },
        ]
      : [
          { x: cut.position, y: max.y + REACH },
          { x: cut.position, y: min.y - REACH },
        ];
  return cut.flipped === true ? { a: b, b: a } : { a, b };
};

const CutContainer = ({ session }: Props): JSX.Element | null => {
  const t = useTranslate();
  const { settings, bounds } = useEditorValue(session, (s) => s.view3d, session.state().view3d);
  const { cut } = settings;
  if (bounds === undefined) return null;
  const line = cut === undefined ? undefined : sectionLine(cut, bounds);
  const save = (): void => {
    if (line === undefined) return;
    const model = session.document.model();
    const view = newLineView(model, "section", { ...line, levelId: session.levelId }, t);
    if (session.execute(putView(view))) session.openView({ kind: "view", id: view.id });
  };
  return (
    <CutSection
      cut={cut}
      onChange={(patch) => {
        if (cut !== undefined) session.setSceneSettings({ cut: cutEdited(cut, patch, bounds) });
      }}
      onSave={line === undefined ? undefined : save}
      onToggle={() => {
        session.setSceneSettings({ cut: cutToggle(cut, bounds) });
      }}
      range={cutRange(cut?.direction ?? "longitudinal", bounds)}
    />
  );
};

export const SceneProperties = ({ session }: Props): JSX.Element | null => {
  const t = useTranslate();
  const { shown } = useEditorValue(session, (s) => s.view3d, session.state().view3d);
  if (!shown) return null;
  return (
    <section aria-label={t("view3d.properties")} className="app-form-section">
      <h3 className="app-panel-heading">{t("view3d.properties")}</h3>
      <HiddenRowContainer pane="scene" session={session} />
      <CutContainer session={session} />
    </section>
  );
};

/** The cut plane selected: its controls alone. */
export const CutProperties = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  return (
    <>
      <PanelHeader subtitle={t("properties.selectedOne")} title={t("view3d.cut")} />
      <CutContainer session={session} />
    </>
  );
};
