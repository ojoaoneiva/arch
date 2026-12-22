/** The always-visible Modify column, next to the side panel (doc 08). Snap and Ortho toggle. */
import { IconButton, Tooltip } from "@grafita/ui";
import type { JSX } from "react";
import type { AppCommand, CommandRegistry } from "../commands/command-registry.ts";
import { Icon } from "../icons/icon.tsx";
import { ICONS } from "../icons/icon-set.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ModifyColumnProps {
  readonly registry: CommandRegistry;
  readonly activeTool: string | undefined;
  readonly toggles: ReadonlySet<string>;
  readonly onActivate: (command: AppCommand) => void;
  readonly onToggle: (command: AppCommand) => void;
}

export const ModifyColumn = (props: ModifyColumnProps): JSX.Element => {
  const t = useTranslate();
  const button = (command: AppCommand, active: boolean, onClick: () => void) => {
    const label = t(command.labelKey);
    const hint = command.shortcut === undefined ? label : `${label} (${command.shortcut})`;
    return (
      <Tooltip content={hint} key={command.id}>
        <IconButton
          active={active}
          icon={<Icon size={18} strokes={ICONS[command.icon]} />}
          label={label}
          onClick={onClick}
        />
      </Tooltip>
    );
  };
  return (
    <aside aria-label={t("modify.label")} className="app-modify-column">
      {props.registry.inGroup("modify").map((c) =>
        button(c, c.id === props.activeTool, () => {
          props.onActivate(c);
        }),
      )}
      <span aria-hidden="true" className="app-modify-divider" />
      {props.registry.inGroup("toggles").map((c) =>
        button(c, props.toggles.has(c.id), () => {
          props.onToggle(c);
        }),
      )}
    </aside>
  );
};
