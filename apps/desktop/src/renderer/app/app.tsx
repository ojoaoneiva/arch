/**
 * The editor shell (M0-B7): composes the approved layout and holds interface state only
 * (rule 1: no model data here; the project lives in core and the platform).
 */
import type { PlatformServices } from "@grafita/core";
import { useMemo, type JSX } from "react";
import { createCommandRegistry } from "../commands/command-registry.ts";
import { DEFAULT_COMMANDS, TOOLBAR_GROUPS } from "../commands/default-commands.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PanelBoundary } from "../layout/panel-boundary.tsx";
import { TitleBar } from "../layout/title-bar.tsx";
import { Toolbar } from "../layout/toolbar.tsx";
import { ViewTabs } from "../layout/view-tabs.tsx";
import { Workspace } from "../layout/workspace.tsx";
import { EditorSidebar } from "./editor-sidebar.tsx";
import { panelErrorProps } from "./panel-error-props.ts";
import { useActiveTool } from "./use-active-tool.ts";
import { useProject } from "./use-project.ts";

const GROUND_PLAN = "ground-plan";
const noop = (): void => undefined;

export const App = ({ platform }: { readonly platform: PlatformServices }): JSX.Element => {
  const t = useTranslate();
  const registry = useMemo(() => createCommandRegistry(DEFAULT_COMMANDS), []);
  const { project, title, save } = useProject(platform, t("app.untitledProject"));
  const tool = useActiveTool(registry);
  const views = useMemo(() => [{ id: GROUND_PLAN, title: t("views.groundPlan") }], [t]);
  const levels = (project?.snapshot.levels ?? []).map((l) => ({ id: l.id, title: l.name }));
  const errors = panelErrorProps(t, platform);
  const hint = tool.command === undefined ? t("workspace.idle") : t(tool.command.labelKey);

  return (
    <div className="app-shell">
      <TitleBar
        canRedo={false}
        canUndo={false}
        onRedo={noop}
        onSave={save}
        onUndo={noop}
        projectTitle={title}
        viewTitle={t("views.groundPlan")}
      />
      <Toolbar
        activeTool={tool.id}
        groups={TOOLBAR_GROUPS}
        onActivate={tool.activate}
        registry={registry}
      />
      <ViewTabs activeId={GROUND_PLAN} onClose={noop} onSelect={noop} tabs={views} />
      <PanelBoundary {...errors} name="workspace">
        <Workspace hint={hint} scale="1:50" />
      </PanelBoundary>
      <EditorSidebar
        errors={errors}
        levels={levels}
        plans={views}
        registry={registry}
        tool={tool}
      />
    </div>
  );
};
