/**
 * Containers of the building panels (M2): properties of the selected building element and its
 * phase, and the project data (site, title block, finishes). They read the session and turn edits into
 * commands (rule 2); presentation stays in layout/.
 */
import { DEFAULT_LATITUDE, updateProject, type Element, type Model } from "@grafita/core";
import type { JSX } from "react";
import { commonPhase, elementFields, PHASE_OPTIONS } from "../editor/bim/element-fields.ts";
import { laidOut } from "../editor/bim/field-layout.ts";
import { detailJoinery } from "../editor/bim/joinery-sheet.ts";
import { sharedLight } from "../editor/bim/light-fields.ts";
import { propertyChange } from "../editor/bim/property-change.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { ProjectSettings } from "../layout/project-settings.tsx";
import { PropertiesForm, type FormField } from "../layout/properties-form.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { WallCompositionPanel } from "./wall-composition-panel.tsx";
import { WindowLeavesPanel } from "./window-leaves-panel.tsx";
import { ProjectDataPanel } from "./view-panels.tsx";

type Props = { readonly session: EditorSession };

/** "Detalhar marcenaria": the detail view and its sheet, then the sheet opens (M4.4). */
const DetailJoinery = ({ session, run }: Props & { readonly run: Element }): JSX.Element => {
  const t = useTranslate();
  return (
    <button
      className="app-link-button"
      onClick={() => {
        const detail = detailJoinery(session.state().model, run, t);
        if (session.execute(detail.command))
          session.openView({ kind: "sheet", id: detail.sheet.id });
      }}
      type="button"
    >
      {t("joinery.detail")}
    </button>
  );
};

/** What a kind adds under its fields: the wall's composition, the joinery's detail, the
 * window's leaves. */
const Extra = ({
  session,
  single,
}: Props & { readonly single: Element | undefined }): JSX.Element | null => {
  if (single?.kind === "wall") return <WallCompositionPanel session={session} wall={single} />;
  if (single?.kind === "joinery") return <DetailJoinery run={single} session={session} />;
  if (single?.kind === "window") return <WindowLeavesPanel session={session} window={single} />;
  return null;
};

/** Building properties and phase of the selection; nothing when it holds no building element. */
export const BuildingProperties = ({ session }: Props): JSX.Element | null => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const elements = [...selection].flatMap((id) => model.elements.get(id) ?? []);
  const single = elements.length === 1 ? elements[0] : undefined;
  const fields = single === undefined ? sharedLight(elements) : elementFields(model, single);
  if (elements.length === 0) return null;
  const phase: FormField = {
    key: "phase",
    labelKey: "properties.phase",
    kind: "select",
    value: commonPhase(elements) ?? "",
    options: PHASE_OPTIONS,
  };
  const onChange = (key: string, value: string): void => {
    const change = propertyChange(elements, fields, key, value);
    if (change.command === undefined || !session.execute(change.command)) return;
    if (change.defaults !== undefined) session.setDefaults(change.defaults);
  };
  const kind = single?.kind ?? "";
  return (
    <>
      <PropertiesForm fields={laidOut(kind, fields)} onChange={onChange} />
      <Extra session={session} single={single} />
      <PropertiesForm fields={laidOut(kind, [phase])} onChange={onChange} />
    </>
  );
};

const parseDecimal = (value: string): number => Number(value.replace(",", "."));

/** Latitude and north of the site (sun of the 3D view, M2.7). */
const SiteSettings = ({ session, model }: Props & { readonly model: Model }): JSX.Element => {
  const project = (patch: Parameters<typeof updateProject>[0]): void => {
    session.execute(updateProject(patch));
  };
  return (
    <ProjectSettings
      latitude={model.project.latitude ?? DEFAULT_LATITUDE}
      northDegrees={Math.round((((model.project.north ?? 0) * 180) / Math.PI) * 10) / 10}
      onLatitude={(value) => {
        const latitude = parseDecimal(value);
        if (Number.isFinite(latitude)) project({ latitude });
      }}
      onNorth={(value) => {
        const degrees = parseDecimal(value);
        if (Number.isFinite(degrees)) project({ north: (degrees * Math.PI) / 180 });
      }}
    />
  );
};

/** Site, title block and finishes, folded under the tree ("Dados do projeto"). */
export const ProjectData = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  return (
    <details className="app-nav-data">
      <summary>{t("panel.projectData")}</summary>
      <SiteSettings model={model} session={session} />
      <ProjectDataPanel session={session} />
    </details>
  );
};
