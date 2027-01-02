/**
 * The File menu of the title bar: New, Open, Save, Save as, then the imports and an "Exportar"
 * group that opens in place with every export (DXF, PDF, sheets, SketchUp, the 3D image).
 */
import { useState, type JSX } from "react";
import type { EditAction } from "../commands/edit-shortcuts.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

type FileAction = Extract<
  EditAction,
  | "new"
  | "open"
  | "openModel"
  | "openDemoInterior"
  | "openDemoExterior"
  | "openDemoTropical"
  | "openDemoDusk"
  | "openDemoMaquette"
  | "save"
  | "saveAs"
>;

/**
 * "Projeto modelo" (M5B.8) opens the design's base project as a new, unsaved project; the two
 * demonstration scenes (M8) open the content library's interior and exterior the same way.
 */
const ITEMS: readonly FileAction[] = [
  "new",
  "open",
  "openModel",
  "openDemoInterior",
  "openDemoExterior",
  "openDemoTropical",
  "openDemoDusk",
  "openDemoMaquette",
  "save",
  "saveAs",
];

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

interface GroupProps {
  readonly entries: readonly (readonly [string, () => void])[];
  readonly runner: (run: () => void) => () => void;
}

const ExportGroup = ({ entries, runner }: GroupProps): JSX.Element | null => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  if (entries.length === 0) return null;
  return (
    <li role="none">
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="app-file-menu-item app-file-menu-group"
        onClick={() => {
          setOpen((current) => !current);
        }}
        role="menuitem"
        type="button"
      >
        {t("command.exportGroup")}
        <span aria-hidden="true" className="app-file-menu-caret" />
      </button>
      {open ? (
        <ul className="app-file-menu-sublist" role="menu">
          {entries.map(([key, run]) => (
            <Item key={key} label={t(`command.${key}`)} run={runner(run)} />
          ))}
        </ul>
      ) : null}
    </li>
  );
};

export const FileMenu = ({ actions, exchange = {} }: FileMenuProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const runner = (run: () => void) => () => {
    setOpen(false);
    run();
  };
  const extra = Object.entries(exchange);
  const imports = extra.filter(([key]) => !key.startsWith("export"));
  const exports = extra.filter(([key]) => key.startsWith("export"));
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
          {imports.map(([key, run]) => (
            <Item key={key} label={t(`command.${key}`)} run={runner(run)} />
          ))}
          <ExportGroup entries={exports} runner={runner} />
        </ul>
      ) : null}
    </div>
  );
};
