/** One toolbar slot: a tool, or a ▾ menu of variants (design board, toolbar and menus). */
import { Tooltip } from "@grafita/ui";
import { useCallback, useRef, useState, type JSX } from "react";
import type { AppCommand, CommandMenu, CommandRegistry } from "../commands/command-registry.ts";
import { Icon } from "../icons/icon.tsx";
import type { IconRef } from "../icons/icon-library.ts";
import { LineIcon } from "../icons/line-icon.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { useDismiss } from "./use-dismiss.ts";

interface FaceProps {
  readonly icon: IconRef;
  readonly label: string;
  readonly more: boolean;
}

const Face = ({ icon, label, more }: FaceProps): JSX.Element => (
  <>
    <span className="app-tool-icon" data-more={more}>
      <Icon icon={icon} size={22} />
      {more ? (
        <span className="app-tool-caret">
          <LineIcon name="caret" size={8} strokeWidth={1.4} />
        </span>
      ) : null}
    </span>
    <span className="app-tool-label">{label}</span>
  </>
);

const hintOf = (label: string, shortcut: string | undefined): string =>
  shortcut === undefined ? label : `${label} (${shortcut})`;

export interface ToolButtonProps {
  readonly command: AppCommand;
  readonly active: boolean;
  readonly onActivate: (command: AppCommand) => void;
}

export const ToolButton = ({ command, active, onActivate }: ToolButtonProps): JSX.Element => {
  const t = useTranslate();
  const label = t(command.labelKey);
  return (
    <Tooltip content={hintOf(label, command.shortcut)}>
      <button
        aria-pressed={active}
        className="app-tool"
        data-active={active}
        onClick={() => {
          onActivate(command);
        }}
        type="button"
      >
        <Face icon={command.icon} label={label} more={false} />
      </button>
    </Tooltip>
  );
};

/** Where the menu opens: under its button, in window coordinates (the toolbar scrolls). */
export interface MenuAnchor {
  readonly left: number;
  readonly top: number;
}

const MENU_OFFSET_PX = 47;

interface MenuListProps {
  readonly anchor: MenuAnchor;
  readonly label: string;
  readonly commands: readonly AppCommand[];
  readonly activeTool: string | undefined;
  readonly onPick: (command: AppCommand) => void;
}

const MenuList = ({ anchor, label, commands, activeTool, onPick }: MenuListProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div aria-label={label} className="app-tool-menu" role="menu" style={anchor}>
      {commands.map((command) => (
        <button
          className="app-tool-menu-item"
          data-active={command.id === activeTool}
          key={command.id}
          onClick={() => {
            onPick(command);
          }}
          role="menuitem"
          type="button"
        >
          <span className="app-tool-menu-icon">
            <Icon icon={command.icon} size={20} />
          </span>
          <span>{t(command.labelKey)}</span>
          {command.shortcut === undefined ? null : (
            <span className="app-tool-menu-shortcut">{command.shortcut}</span>
          )}
        </button>
      ))}
    </div>
  );
};

export interface MenuButtonProps {
  readonly menu: CommandMenu;
  readonly registry: CommandRegistry;
  readonly activeTool: string | undefined;
  readonly onActivate: (command: AppCommand) => void;
}

export const MenuButton = (props: MenuButtonProps): JSX.Element => {
  const t = useTranslate();
  const [anchor, setAnchor] = useState<MenuAnchor | undefined>();
  const open = anchor !== undefined;
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setAnchor(undefined);
  }, []);
  useDismiss(root, open, close);
  const commands = props.menu.commands.flatMap((id) => props.registry.get(id) ?? []);
  const active = commands.some((command) => command.id === props.activeTool);
  return (
    <div className="app-tool-slot" ref={root}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-pressed={active}
        className="app-tool"
        data-active={active || open}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setAnchor(open ? undefined : { left: box.left, top: box.top + MENU_OFFSET_PX });
        }}
        type="button"
      >
        <Face icon={props.menu.icon} label={t(props.menu.labelKey)} more />
      </button>
      {open ? (
        <MenuList
          anchor={anchor}
          activeTool={props.activeTool}
          commands={commands}
          label={t(props.menu.labelKey)}
          onPick={(command) => {
            props.onActivate(command);
            close();
          }}
        />
      ) : null}
    </div>
  );
};
