/** Right side of the editor: the Modify column and the Properties / Navigator panel. */
import { useState, type JSX } from "react";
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
import { LayersContainer, SelectionContainer } from "./use-drawing-panels.tsx";
import { BuildingNavigator, BuildingProperties } from "./building-panels.tsx";
import { ShownProperties } from "./view-panels.tsx";

export interface EditorSidebarProps {
  readonly registry: CommandRegistry;
  readonly tool: ActiveTool;
  readonly toggles: Toggles;
  readonly session: EditorSession | undefined;
  readonly levels: readonly NavigatorItem[];
  readonly errors: PanelErrorProps;
}

type NavigatorProps = Pick<EditorSidebarProps, "registry" | "tool" | "session" | "levels">;

const SidebarNavigator = ({ registry, tool, session, levels }: NavigatorProps): JSX.Element =>
  session === undefined ? (
    <NavigatorPanel groups={[{ id: "levels", titleKey: "panel.levels", items: levels }]} />
  ) : (
    <>
      <BuildingNavigator
        onPlaceFurniture={() => {
          const furniture = registry.get("furniture");
          if (furniture !== undefined) tool.activate(furniture);
        }}
        onPlaceJoinery={() => {
          const cabinet = registry.get("cabinet");
          if (cabinet !== undefined) tool.activate(cabinet);
        }}
        session={session}
      />
      <LayersContainer session={session} />
    </>
  );

const SidebarProperties = ({ session }: Pick<EditorSidebarProps, "session">): JSX.Element => {
  const t = useTranslate();
  return session === undefined ? (
    <p className="app-empty">{t("panel.nothingSelected")}</p>
  ) : (
    <>
      <ShownProperties session={session} />
      <BuildingProperties session={session} />
      <SelectionContainer session={session} />
    </>
  );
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
  return (
    <>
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
          navigator={
            <SidebarNavigator levels={levels} registry={registry} session={session} tool={tool} />
          }
          onTabChange={setTab}
          properties={<SidebarProperties session={session} />}
          tab={tab}
        />
      </PanelBoundary>
    </>
  );
};
