/**
 * The editor shell: composes the approved layout (A6 · F2) around the open project.
 * Holds interface state only; the model lives in the editor session's document (rule 1).
 */
import type { PlatformServices } from "@grafita/core";
import { useEffect, useMemo, type JSX } from "react";
import { createCommandRegistry } from "../commands/command-registry.ts";
import { DEFAULT_COMMANDS, TOOLBAR_LAYOUT } from "../commands/default-commands.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PanelBoundary } from "../layout/panel-boundary.tsx";
import { Toolbar } from "../layout/toolbar.tsx";
import { ViewTabs } from "../layout/view-tabs.tsx";
import { EditorSidebar } from "./editor-sidebar.tsx";
import { EditorTitleBar } from "./editor-title-bar.tsx";
import { EditorWorkspace } from "./editor-workspace.tsx";
import { panelErrorProps } from "./panel-error-props.ts";
import { useActiveTool } from "./use-active-tool.ts";
import { useEditShortcuts } from "./use-edit-shortcuts.ts";
import { useEditorKeyboard } from "./use-editor-keyboard.ts";
import { useEditorProject } from "./use-editor-project.ts";
import { useToggles } from "./use-toggles.ts";

const GROUND_PLAN = "ground-plan";
const noop = (): void => undefined;

export const App = ({ platform }: { readonly platform: PlatformServices }): JSX.Element => {
  const t = useTranslate();
  const registry = useMemo(() => createCommandRegistry(DEFAULT_COMMANDS), []);
  const project = useEditorProject(platform, t);
  const { session } = project;
  const tool = useActiveTool(registry);
  const toggles = useToggles(["snap"]);
  useEditShortcuts(project.actions);
  const commandText = useEditorKeyboard(registry, { session, tool, toggles });
  useEffect(() => {
    session?.activateTool(tool.id);
  }, [session, tool.id]);
  useEffect(() => {
    session?.setSnapOptions({ objects: toggles.on.has("snap"), ortho: toggles.on.has("ortho") });
  }, [session, toggles.on]);
  const views = useMemo(() => [{ id: GROUND_PLAN, title: t("views.groundPlan") }], [t]);
  const levels = [...(session?.document.model().levels.values() ?? [])];
  const errors = panelErrorProps(t, platform);
  const onRendererError = (message: string): void => {
    platform.diagnostics.reportError("plan-canvas", message);
  };

  return (
    <div className="app-shell">
      <EditorTitleBar project={project} viewTitle={t("views.groundPlan")} />
      <Toolbar
        activeTool={tool.id}
        layout={TOOLBAR_LAYOUT}
        onActivate={tool.activate}
        registry={registry}
      />
      <ViewTabs activeId={GROUND_PLAN} onClose={noop} onSelect={noop} tabs={views} />
      <PanelBoundary {...errors} name="workspace">
        <EditorWorkspace
          commandText={commandText}
          onRendererError={onRendererError}
          session={session}
        />
      </PanelBoundary>
      <EditorSidebar
        errors={errors}
        levels={levels.map((level) => ({ id: level.id, title: level.name }))}
        plans={views}
        registry={registry}
        session={session}
        toggles={toggles}
        tool={tool}
      />
    </div>
  );
};
