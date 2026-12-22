/** One strip with every tool, grouped and separated by thin dividers (doc 08, section 10). */
import { Tooltip } from "@grafita/ui";
import { Fragment, type JSX } from "react";
import type { AppCommand, CommandGroup, CommandRegistry } from "../commands/command-registry.ts";
import { Icon } from "../icons/icon.tsx";
import { ICONS } from "../icons/icon-set.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ToolbarProps {
  readonly registry: CommandRegistry;
  readonly groups: readonly CommandGroup[];
  readonly activeTool: string | undefined;
  readonly onActivate: (command: AppCommand) => void;
}

const ToolbarButton = ({
  command,
  active,
  onActivate,
}: {
  readonly command: AppCommand;
  readonly active: boolean;
  readonly onActivate: (command: AppCommand) => void;
}): JSX.Element => {
  const t = useTranslate();
  const label = t(command.labelKey);
  const hint = command.shortcut === undefined ? label : `${label} (${command.shortcut})`;
  return (
    <Tooltip content={hint}>
      <button
        aria-pressed={active}
        className="app-tool"
        data-active={active}
        onClick={() => {
          onActivate(command);
        }}
        type="button"
      >
        <Icon strokes={ICONS[command.icon]} />
        <span className="app-tool-label">{label}</span>
      </button>
    </Tooltip>
  );
};

export const Toolbar = ({
  registry,
  groups,
  activeTool,
  onActivate,
}: ToolbarProps): JSX.Element => {
  const t = useTranslate();
  return (
    <nav aria-label={t("toolbar.label")} className="app-toolbar">
      {groups.map((group, index) => (
        <Fragment key={group}>
          {index > 0 ? <span aria-hidden="true" className="app-toolbar-divider" /> : null}
          {registry.inGroup(group).map((command) => (
            <ToolbarButton
              active={command.id === activeTool}
              command={command}
              key={command.id}
              onActivate={onActivate}
            />
          ))}
        </Fragment>
      ))}
    </nav>
  );
};
