/** Right side of the editor: the Modify column and the Properties / Navigator panel. */
import { useEffect, useState, type JSX } from "react";
import type { CommandRegistry } from "../commands/command-registry.ts";
import { MODIFY_LAYOUT } from "../commands/default-commands.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { ModifyColumn } from "../layout/modify-column.tsx";
import { NavigatorPanel, type NavigatorItem } from "../layout/navigator-panel.tsx";
import { PanelBoundary } from "../layout/panel-boundary.tsx";
import { SidePanel, type PanelTab } from "../layout/side-panel.tsx";
import type { PanelErrorProps } from "./panel-error-props.ts";
import type { ActiveTool } from "./use-active-tool.ts";
import type { Toggles } from "./use-toggles.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { ProjectNavigator } from "./project-navigator.tsx";
import { PropertiesContent, useToolPanel } from "./properties-panel.tsx";

export interface EditorSidebarProps {
  readonly registry: CommandRegistry;
  readonly tool: ActiveTool;
  readonly toggles: Toggles;
  readonly session: EditorSession | undefined;
  readonly levels: readonly NavigatorItem[];
  readonly errors: PanelErrorProps;
}

type NavigatorProps = Pick<EditorSidebarProps, "session" | "levels">;

const SidebarNavigator = ({ session, levels }: NavigatorProps): JSX.Element =>
  session === undefined ? (
    <NavigatorPanel groups={[{ id: "levels", titleKey: "panel.levels", items: levels }]} />
  ) : (
    <ProjectNavigator session={session} />
  );

const SidebarProperties = ({
  session,
  toolId,
}: Pick<EditorSidebarProps, "session"> & { readonly toolId: string | undefined }): JSX.Element => {
  const t = useTranslate();
  return session === undefined ? (
    <p className="app-empty">{t("panel.nothingSelected")}</p>
  ) : (
    <PropertiesContent session={session} toolId={toolId} />
  );
};

/** A tool that inserts an element opens Properties on what it will insert (M5B). */
const useToolOpensProperties = (
  session: EditorSession,
  toolId: string | undefined,
  open: () => void,
): void => {
  const inserts = useToolPanel(session, toolId) !== undefined;
  useEffect(() => {
    if (inserts) open();
  }, [inserts, toolId, open]);
};

const ToolWatch = ({
  session,
  toolId,
  open,
}: {
  readonly session: EditorSession;
  readonly toolId: string | undefined;
  readonly open: () => void;
}): null => {
  useToolOpensProperties(session, toolId, open);
  return null;
};

const openProperties = (setTab: (tab: PanelTab) => void) => (): void => {
  setTab("properties");
};

export const EditorSidebar = ({
  registry,
  tool,
  toggles,
  session,
  levels,
  errors,
}: EditorSidebarProps): JSX.Element => {
  const [tab, setTab] = useState<PanelTab>("properties");
  const [open] = useState(() => openProperties(setTab));
  return (
    <>
      {session === undefined ? null : <ToolWatch open={open} session={session} toolId={tool.id} />}
      <ModifyColumn
        activeTool={tool.id}
        onActivate={tool.activate}
        onToggle={(command) => {
          toggles.flip(command.id);
        }}
        layout={MODIFY_LAYOUT}
        registry={registry}
        toggles={toggles.on}
      />
      <PanelBoundary {...errors} name="side-panel">
        <SidePanel
          navigator={<SidebarNavigator levels={levels} session={session} />}
          onTabChange={setTab}
          properties={<SidebarProperties session={session} toolId={tool.id} />}
          tab={tab}
        />
      </PanelBoundary>
    </>
  );
};
