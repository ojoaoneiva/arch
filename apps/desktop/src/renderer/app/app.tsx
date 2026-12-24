/**
 * The editor shell: composes the approved layout (A6 · F2) around the open project.
 * Holds interface state only; the model lives in the editor session's document (rule 1).
 */
import type { PlatformServices } from "@grafita/core";
import { useMemo, useState, type JSX } from "react";
import { createCommandRegistry } from "../commands/command-registry.ts";
import { DEFAULT_COMMANDS, TOOLBAR_LAYOUT } from "../commands/default-commands.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PanelBoundary } from "../layout/panel-boundary.tsx";
import { ScheduleDialog } from "../layout/schedule-dialog.tsx";
import { Toolbar } from "../layout/toolbar.tsx";
import type { EditorSession } from "../editor/editor-session.ts";
import { ViewTabs } from "../layout/view-tabs.tsx";
import { EditorSidebar } from "./editor-sidebar.tsx";
import { EditorTitleBar } from "./editor-title-bar.tsx";
import { EditorWorkspace } from "./editor-workspace.tsx";
import { panelErrorProps } from "./panel-error-props.ts";
import { RESTING_TOOL, useActiveTool } from "./use-active-tool.ts";
import { useEditShortcuts } from "./use-edit-shortcuts.ts";
import { useEditorKeyboard } from "./use-editor-keyboard.ts";
import { useEditorProject } from "./use-editor-project.ts";
import { useExchange } from "./use-exchange.ts";
import { useSchedule, withSchedules, type OpenSchedule } from "./use-schedule.ts";
import { useRestWhenFinished, useSessionSync } from "./use-session-sync.ts";
import { useToggles } from "./use-toggles.ts";
import { useShownTitle } from "./use-shown-title.ts";
import { useViewTabs } from "./use-view-tabs.ts";

const rendererErrors =
  (platform: PlatformServices) =>
  (message: string): void => {
    platform.diagnostics.reportError("plan-canvas", message);
  };

const ShownSchedule = ({ schedule }: { readonly schedule: OpenSchedule }): JSX.Element | null =>
  schedule.shown === undefined ? null : (
    <ScheduleDialog
      onClose={schedule.close}
      onExport={schedule.exportAs}
      schedule={schedule.shown}
      status={schedule.status}
    />
  );

const OpenTabs = ({ session }: { readonly session: EditorSession | undefined }): JSX.Element => {
  const tabs = useViewTabs(session, useTranslate());
  return (
    <ViewTabs
      activeId={tabs.activeId}
      onClose={tabs.close}
      onMove={tabs.move}
      onSelect={tabs.select}
      tabs={tabs.tabs}
    />
  );
};

/** Arquivo › Exportar imagem 3D: a count of requests the 3D view answers with a picture. */
const usePhotoMenu = (
  actions: Readonly<Record<string, () => void>>,
): readonly [Readonly<Record<string, () => void>>, number] => {
  const [request, setRequest] = useState(0);
  const withImage = useMemo(
    () => ({
      ...actions,
      exportImage: () => {
        setRequest((n) => n + 1);
      },
    }),
    [actions],
  );
  return [withImage, request];
};

export const App = ({ platform }: { readonly platform: PlatformServices }): JSX.Element => {
  const t = useTranslate();
  const registry = useMemo(() => createCommandRegistry(DEFAULT_COMMANDS), []);
  const project = useEditorProject(platform, t);
  const { session } = project;
  const exchange = useExchange(platform, session, t);
  const [exchangeActions, photoRequest] = usePhotoMenu(exchange.actions);
  const schedule = useSchedule(platform, session, t);
  const tool = withSchedules(useActiveTool(registry), schedule);
  const toggles = useToggles(["snap"]);
  useEditShortcuts(project.actions);
  const commandText = useEditorKeyboard(registry, { session, tool, toggles });
  useSessionSync(session, tool.id, toggles.on);
  useRestWhenFinished(session, tool.rest);
  const title = useShownTitle(session, t);
  const levels = [...(session?.document.model().levels.values() ?? [])];
  const errors = panelErrorProps(t, platform);
  return (
    <div className="app-shell">
      <EditorTitleBar exchange={exchangeActions} project={project} viewTitle={title} />
      <Toolbar
        activeTool={tool.id}
        layout={TOOLBAR_LAYOUT}
        onActivate={tool.activate}
        registry={registry}
      />
      <OpenTabs session={session} />
      <PanelBoundary {...errors} name="workspace">
        <EditorWorkspace
          commandText={commandText}
          notice={exchange.notice}
          onPhoto={exchange.exportPhoto}
          photoRequest={photoRequest}
          onRendererError={rendererErrors(platform)}
          session={session}
          toolLabelKey={tool.id === RESTING_TOOL ? undefined : tool.command?.labelKey}
        />
      </PanelBoundary>
      <EditorSidebar
        errors={errors}
        levels={levels.map((level) => ({ id: level.id, title: level.name }))}
        registry={registry}
        session={session}
        toggles={toggles}
        tool={tool}
      />
      <ShownSchedule schedule={schedule} />
    </div>
  );
};
