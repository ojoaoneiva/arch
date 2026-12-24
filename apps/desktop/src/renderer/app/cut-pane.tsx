/**
 * The cut plane of the 3D view (M5C.6, ADR-057), the container of the cut panel: the plane's
 * range comes from the model's extent, and "Salvar como corte" makes a section view along the
 * plane, looking at what the plane keeps, which opens.
 */
import { putView, type SceneCut, type ViewLine } from "@grafita/core";
import { cutRange, middleCut, type Bounds } from "@grafita/render3d";
import type { JSX } from "react";
import { newLineView } from "../editor/bim/saved-views.ts";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { CutPanel } from "../layout/cut-panel.tsx";

/** How far the section line reaches past the model on each side, in millimetres. */
const REACH = 1000;

/** The cut after the bar's button: a plane across the middle, or none when one is shown. */
export const cutToggle = (
  settings: View3dSettings,
  bounds: Bounds | undefined,
): SceneCut | undefined =>
  settings.cut !== undefined || bounds === undefined
    ? undefined
    : middleCut("longitudinal", bounds);

/**
 * The section line of a vertical cut. A section looks to the left of a → b: a longitudinal
 * cut keeps larger y, so its line runs towards +x (whose left is +y); a transversal cut keeps
 * larger x, so its line runs towards -y (whose left is +x). A horizontal cut is a plan, not
 * a section: none.
 */
export const sectionLine = (cut: SceneCut, bounds: Bounds): ViewLine | undefined => {
  const { min, max } = bounds;
  if (cut.direction === "longitudinal")
    return { a: { x: min.x - REACH, y: cut.position }, b: { x: max.x + REACH, y: cut.position } };
  if (cut.direction === "transversal")
    return { a: { x: cut.position, y: max.y + REACH }, b: { x: cut.position, y: min.y - REACH } };
  return undefined;
};

export interface CutPaneProps {
  readonly session: EditorSession;
  readonly settings: View3dSettings;
  readonly bounds: Bounds | undefined;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
}

export const CutPane = ({
  session,
  settings,
  bounds,
  onChange,
}: CutPaneProps): JSX.Element | null => {
  const t = useTranslate();
  const { cut } = settings;
  if (cut === undefined || bounds === undefined) return null;
  const line = sectionLine(cut, bounds);
  const save = (): void => {
    if (line === undefined) return;
    const model = session.document.model();
    const view = newLineView(model, "section", { ...line, levelId: session.levelId }, t);
    if (session.execute(putView(view))) session.openView({ kind: "view", id: view.id });
  };
  return (
    <CutPanel
      cut={cut}
      onChange={(next) => {
        const direction = next.direction !== cut.direction;
        onChange({ cut: direction ? middleCut(next.direction, bounds) : next });
      }}
      onSave={line === undefined ? undefined : save}
      range={cutRange(cut.direction, bounds)}
    />
  );
};
