/** The File menu of the title bar: New, Open, Save, Save as. */
import { useState, type JSX } from "react";
import type { EditAction } from "../commands/edit-shortcuts.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

type FileAction = Extract<EditAction, "new" | "open" | "save" | "saveAs">;

const ITEMS: readonly FileAction[] = ["new", "open", "save", "saveAs"];

export interface FileMenuProps {
  readonly actions: Readonly<Record<FileAction, () => void>>;
}

export const FileMenu = ({ actions }: FileMenuProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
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
            <li key={action} role="none">
              <button
                className="app-file-menu-item"
                onClick={() => {
                  setOpen(false);
                  actions[action]();
                }}
                role="menuitem"
                type="button"
              >
                {t(`command.${action}`)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
