/**
 * What Properties shows (M5B, design boards A6 and "Ferramenta …"): while a tool that inserts
 * an element is active, the element it will insert (an edit changes the defaults); with a
 * selection, the selected element; otherwise the view being shown (phase filter, or the saved
 * view's and sheet's own fields). Reads the session; presentation stays in layout/.
 */
import type { JSX } from "react";
import { elementTitle } from "../editor/bim/element-title.ts";
import { filterOf, PHASE_FILTERS, phasesOf } from "../editor/bim/phase-filter.ts";
import { toolChange, toolPanel, type ToolPanel } from "../editor/bim/tool-fields.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PanelHeader } from "../layout/panel-header.tsx";
import { PropertiesForm, type FormField } from "../layout/properties-form.tsx";
import { BuildingProperties } from "./building-panels.tsx";
import { HiddenRowContainer } from "./conceal-containers.tsx";
import { FiguresContainer } from "./figures-container.tsx";
import { LevelSeriesPanel } from "./level-series-panel.tsx";
import { CutProperties, SceneProperties } from "./scene-properties.tsx";
import { SelectionContainer } from "./use-drawing-panels.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { useShownTitle } from "./use-shown-title.ts";
import { ShownProperties } from "./view-panels.tsx";

type Props = { readonly session: EditorSession };

/** The panel of the active tool, if it inserts an element. */
export const useToolPanel = (
  session: EditorSession,
  toolId: string | undefined,
): ToolPanel | undefined => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const defaults = useEditorValue(session, (s) => s.defaults, session.state().defaults);
  const levelId = useEditorValue(session, (s) => s.levelId, session.state().levelId);
  return toolPanel(toolId, model, defaults, levelId);
};

const ToolProperties = ({
  session,
  toolId,
}: Props & { readonly toolId: string }): JSX.Element | null => {
  const t = useTranslate();
  const panel = useToolPanel(session, toolId);
  if (panel === undefined) return null;
  return (
    <>
      <PanelHeader subtitle={t("properties.inserting")} title={t(panel.titleKey)} />
      <PropertiesForm
        fields={panel.fields}
        onChange={(key, value) => {
          const next = toolChange(toolId, session.state().defaults, key, value);
          if (next !== undefined) session.setDefaults(next);
        }}
      />
    </>
  );
};

const SelectedProperties = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const elements = [...selection].flatMap((id) => model.elements.get(id) ?? []);
  const single = elements.length === 1 ? elements[0] : undefined;
  return (
    <>
      <PanelHeader
        subtitle={
          elements.length === 1
            ? t("properties.selectedOne")
            : t("properties.selectedMany", { count: String(elements.length) })
        }
        title={single === undefined ? t("properties.several") : elementTitle(single, t)}
      />
      <BuildingProperties session={session} />
      <SelectionContainer session={session} />
    </>
  );
};

/** The level plan: its phase filter (it was in the glass pill before M5B). */
const LevelPlanProperties = ({ session }: Props): JSX.Element => {
  const phases = useEditorValue(session, (s) => s.phases, session.state().phases);
  const field: FormField = {
    key: "phases",
    labelKey: "workspace.phases",
    kind: "select",
    value: filterOf(phases),
    options: PHASE_FILTERS.map((f) => ({ value: f, label: `workspace.phaseFilter.${f}` })),
    section: "phase",
  };
  return (
    <PropertiesForm
      fields={[field]}
      onChange={(_key, value) => {
        const filter = PHASE_FILTERS.find((f) => f === value);
        if (filter !== undefined) session.setPhases(phasesOf(filter));
      }}
    />
  );
};

const ShownView = ({ session }: Props): JSX.Element => {
  const t = useTranslate();
  const title = useShownTitle(session, t);
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  return (
    <>
      <PanelHeader subtitle={t("properties.viewIdle")} title={title} />
      {target.kind === "level" ? (
        <>
          <LevelPlanProperties session={session} />
          <HiddenRowContainer pane="plan" session={session} />
          <LevelSeriesPanel session={session} />
        </>
      ) : (
        <ShownProperties session={session} />
      )}
      <SceneProperties session={session} />
    </>
  );
};

export const PropertiesContent = ({
  session,
  toolId,
}: Props & { readonly toolId: string | undefined }): JSX.Element => {
  const panel = useToolPanel(session, toolId);
  const selection = useEditorValue(session, (s) => s.selection, session.state().selection);
  const cutSelected = useEditorValue(session, (s) => s.view3d.cutSelected, false);
  if (toolId === "figures") return <FiguresContainer session={session} />;
  if (panel !== undefined && toolId !== undefined)
    return <ToolProperties session={session} toolId={toolId} />;
  if (selection.size > 0) return <SelectedProperties session={session} />;
  return cutSelected ? <CutProperties session={session} /> : <ShownView session={session} />;
};
