/** The always-visible Modify column beside the drawing (doc 08, A6 · F2). Toggles stay on. */
import { IconButton, Tooltip } from "@grafita/ui";
import { Fragment, type JSX } from "react";
import type { AppCommand, BarLayout, CommandRegistry } from "../commands/command-registry.ts";
import { Icon } from "../icons/icon.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ModifyColumnProps {
  readonly registry: CommandRegistry;
  readonly layout: BarLayout;
  readonly activeTool: string | undefined;
  readonly toggles: ReadonlySet<string>;
  readonly onActivate: (command: AppCommand) => void;
  readonly onToggle: (command: AppCommand) => void;
}

export const ModifyColumn = (props: ModifyColumnProps): JSX.Element => {
  const t = useTranslate();
  const button = (command: AppCommand): JSX.Element => {
    const label = t(command.labelKey);
    const hint = command.shortcut === undefined ? label : `${label} (${command.shortcut})`;
    const toggle = command.toggle === true;
    return (
      <Tooltip content={hint} key={command.id}>
        <IconButton
          active={toggle ? props.toggles.has(command.id) : command.id === props.activeTool}
          icon={<Icon icon={command.icon} size={18} />}
          label={label}
          onClick={() => {
            if (toggle) props.onToggle(command);
            else props.onActivate(command);
          }}
        />
      </Tooltip>
    );
  };
  return (
    <aside aria-label={t("modify.label")} className="app-modify-column">
      {props.layout.map((section, index) => (
        <Fragment key={index}>
          {index > 0 ? <span aria-hidden="true" className="app-modify-divider" /> : null}
          {section.flatMap((entry) => {
            const command = typeof entry === "string" ? props.registry.get(entry) : undefined;
            return command === undefined ? [] : [button(command)];
          })}
        </Fragment>
      ))}
    </aside>
  );
};
