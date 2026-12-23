/**
 * The drawing area: the hint pill on top (the active tool and its next step), the canvas with
 * the controls of each view, and north + scale bottom-left while the plan is shown (doc 08).
 */
import type { JSX, ReactNode } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface WorkspaceProps {
  readonly hint: string;
  /** The active tool's name, in bold before the hint (board "Ferramenta Parede"). */
  readonly hintTitle?: string | undefined;
  /** The command bar: letters or a value being typed (empty hides it). */
  readonly command?: string;
  /** The plan's scale; no legend when the plan is not shown. */
  readonly scale?: string | undefined;
  readonly children?: ReactNode;
}

export const Workspace = ({
  hint,
  hintTitle,
  command = "",
  scale,
  children,
}: WorkspaceProps): JSX.Element => {
  const t = useTranslate();
  return (
    <main aria-label={t("workspace.label")} className="app-workspace">
      <p aria-live="polite" className="app-workspace-hint">
        {hintTitle === undefined ? null : (
          <span className="app-workspace-hint-title">{hintTitle}</span>
        )}
        <span>{hint}</span>
        {command === "" ? null : (
          <kbd aria-label={t("workspace.commandBar")} className="app-command-bar">
            {command}
          </kbd>
        )}
      </p>
      <div className="app-workspace-canvas">{children}</div>
      {scale === undefined ? null : (
        <div className="app-workspace-legend">
          <span aria-label={t("workspace.north")} className="app-north" role="img" />
          <span aria-hidden="true" className="app-north-letter">
            {t("view3d.point.north")}
          </span>
          <span>{t("workspace.scale", { scale })}</span>
        </div>
      )}
    </main>
  );
};
