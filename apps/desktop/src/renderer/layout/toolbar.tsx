/** One strip with every tool, grouped and separated by thin dividers (doc 08, A6 · F2). */
import type { JSX } from "react";
import type { AppCommand, BarLayout, CommandRegistry } from "../commands/command-registry.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { MenuButton, ToolButton } from "./toolbar-button.tsx";

export interface ToolbarProps {
  readonly registry: CommandRegistry;
  readonly layout: BarLayout;
  readonly activeTool: string | undefined;
  readonly onActivate: (command: AppCommand) => void;
}

export const Toolbar = ({
  registry,
  layout,
  activeTool,
  onActivate,
}: ToolbarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <nav
      aria-label={t("toolbar.label")}
      className="app-toolbar"
      onWheel={(event) => {
        // Narrow windows: the wheel scrolls the strip sideways.
        event.currentTarget.scrollBy({ left: event.deltaY });
      }}
    >
      {layout.map((group, index) => (
        <div className="app-toolbar-group" key={index}>
          {group.map((entry) => {
            if (typeof entry !== "string") {
              return (
                <MenuButton
                  activeTool={activeTool}
                  key={entry.id}
                  menu={entry}
                  onActivate={onActivate}
                  registry={registry}
                />
              );
            }
            const command = registry.get(entry);
            return command === undefined ? null : (
              <ToolButton
                active={command.id === activeTool}
                command={command}
                key={command.id}
                onActivate={onActivate}
              />
            );
          })}
        </div>
      ))}
    </nav>
  );
};
