/**
 * The drawing area: a one-line hint on top (next step of the active tool), the canvas, a glass
 * pill with view controls, and north + scale bottom-left (doc 08, anatomy).
 */
import type { JSX, ReactNode } from "react";
import { LineIcon } from "../icons/line-icon.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface WorkspaceProps {
  readonly hint: string;
  /** The command bar: letters or a value being typed (empty hides it). */
  readonly command?: string;
  readonly scale: string;
  readonly children?: ReactNode;
  /** Controls in the glass pill (plan, 3D or split; phase filter). */
  readonly controls?: ReactNode;
}

export const Workspace = ({
  hint,
  command = "",
  scale,
  children,
  controls,
}: WorkspaceProps): JSX.Element => {
  const t = useTranslate();
  return (
    <main aria-label={t("workspace.label")} className="app-workspace">
      <p aria-live="polite" className="app-workspace-hint">
        {hint}
        {command === "" ? null : (
          <kbd aria-label={t("workspace.commandBar")} className="app-command-bar">
            {command}
          </kbd>
        )}
      </p>
      <div className="app-workspace-canvas">{children}</div>
      <div className="app-glass-pill">
        <button
          aria-label={t("workspace.fit")}
          className="app-pill-button"
          title={t("workspace.fit")}
          type="button"
        >
          <LineIcon name="fit" size={16} strokeWidth={1.6} />
        </button>
        {controls === undefined ? null : (
          <>
            <span aria-hidden="true" className="app-pill-divider" />
            {controls}
          </>
        )}
      </div>
      <div className="app-workspace-legend">
        <span aria-label={t("workspace.north")} className="app-north" role="img" />
        <span>{t("workspace.scale", { scale })}</span>
      </div>
    </main>
  );
};
