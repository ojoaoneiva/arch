/** The File menu of the title bar: New, Open, Save, Save as, then import and export. */
import { useState, type JSX } from "react";
import type { EditAction } from "../commands/edit-shortcuts.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

type FileAction = Extract<EditAction, "new" | "open" | "openModel" | "save" | "saveAs">;

/** "Projeto modelo" (M5B.8) opens the design's base project as a new, unsaved project. */
const ITEMS: readonly FileAction[] = ["new", "open", "openModel", "save", "saveAs"];

export interface FileMenuProps {
  readonly actions: Readonly<Record<FileAction, () => void>>;
  /** Import and export entries, keyed by the label's `command.*` key, after a separator. */
  readonly exchange?: Readonly<Record<string, () => void>>;
}

interface ItemProps {
  readonly label: string;
  readonly run: () => void;
}

const Item = ({ label, run }: ItemProps): JSX.Element => (
  <li role="none">
    <button className="app-file-menu-item" onClick={run} role="menuitem" type="button">
      {label}
    </button>
  </li>
);

export const FileMenu = ({ actions, exchange = {} }: FileMenuProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const runner = (run: () => void) => () => {
    setOpen(false);
    run();
  };
  const extra = Object.entries(exchange);
  return (
    <div className="app-file-menu">
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="app-menu-button"
        onClick={() => {
          setOpen((current) => !current);
        }}
        type="button"
      >
        {t("command.file")}
      </button>
      {open ? (
        <ul className="app-file-menu-list" role="menu">
          {ITEMS.map((action) => (
            <Item key={action} label={t(`command.${action}`)} run={runner(actions[action])} />
          ))}
          {extra.length === 0 ? null : <li className="app-file-menu-separator" role="separator" />}
          {extra.map(([key, run]) => (
            <Item key={key} label={t(`command.${key}`)} run={runner(run)} />
          ))}
        </ul>
      ) : null}
    </div>
  );
};
