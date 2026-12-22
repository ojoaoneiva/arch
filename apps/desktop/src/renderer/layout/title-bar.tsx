/** Our own title bar (doc 08): file actions left, project and view centred, native buttons right. */
import type { JSX, ReactNode } from "react";
import { Icon } from "../icons/icon.tsx";
import { ICONS } from "../icons/icon-set.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface TitleBarProps {
  readonly projectTitle: string;
  readonly viewTitle: string;
  /** The File menu (a container: it runs project actions). */
  readonly menu: ReactNode;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onSave: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

export const TitleBar = (props: TitleBarProps): JSX.Element => {
  const t = useTranslate();
  const action = (
    key: string,
    icon: "save" | "undo" | "redo",
    onClick: () => void,
    enabled = true,
  ) => (
    <button
      aria-label={t(key)}
      className="app-title-action"
      disabled={!enabled}
      onClick={onClick}
      title={t(key)}
      type="button"
    >
      <Icon size={16} strokes={ICONS[icon]} />
    </button>
  );
  return (
    <header className="app-title-bar">
      <div className="app-title-left">
        <span aria-hidden="true" className="app-logo" />
        {props.menu}
        {action("command.save", "save", props.onSave)}
        {action("command.undo", "undo", props.onUndo, props.canUndo)}
        {action("command.redo", "redo", props.onRedo, props.canRedo)}
      </div>
      <h1 className="app-window-title">
        {t("app.windowTitle", { project: props.projectTitle, view: props.viewTitle })}
      </h1>
    </header>
  );
};
