/** Our own title bar (doc 08): file actions left, project and view centred, native buttons right. */
import type { JSX, ReactNode } from "react";
import { Icon } from "../icons/icon.tsx";
import type { IconRef } from "../icons/icon-library.ts";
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
  /** Before the native window buttons: the language picker. */
  readonly trailing?: ReactNode;
}

export const TitleBar = (props: TitleBarProps): JSX.Element => {
  const t = useTranslate();
  const action = (key: string, icon: IconRef, onClick: () => void, enabled = true) => (
    <button
      aria-label={t(key)}
      className="app-title-action"
      disabled={!enabled}
      onClick={onClick}
      title={t(key)}
      type="button"
    >
      <Icon icon={icon} size={17} />
    </button>
  );
  return (
    <header className="app-title-bar">
      <div className="app-title-left">
        <span aria-hidden="true" className="app-logo" />
        {props.menu}
        <span aria-hidden="true" className="app-title-divider" />
        {action("command.save", "file/save", props.onSave)}
        {action("command.undo", "file/undo", props.onUndo, props.canUndo)}
        {action("command.redo", "file/redo", props.onRedo, props.canRedo)}
      </div>
      <h1 className="app-window-title">
        {t("app.windowTitle", { project: props.projectTitle, view: props.viewTitle })}
        <span className="app-window-title-app">{t("app.windowTitleSuffix")}</span>
      </h1>
      <div className="app-title-right">{props.trailing}</div>
    </header>
  );
};
