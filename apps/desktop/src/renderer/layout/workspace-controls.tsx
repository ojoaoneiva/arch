/**
 * The plan's floating controls, top right (design boards "Direção A6 · F2" and "3 · Navegador,
 * templates e vista 3D", M5B.19): one glass pill, frame the drawing | 3D, the 3D opening the
 * 3D view beside the plan. Presentational.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";

export const WORKSPACE_MODES = ["plan", "3d", "split"] as const;
export type WorkspaceMode = (typeof WORKSPACE_MODES)[number];

export interface WorkspaceControlsProps {
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onFit: () => void;
}

export const WorkspaceControls = ({ mode, onMode, onFit }: WorkspaceControlsProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-workspace-controls">
      <div className="app-glass">
        <button
          aria-label={t("workspace.fit")}
          className="app-pill-button"
          onClick={onFit}
          title={t("workspace.fit")}
          type="button"
        >
          <LineIcon name="fit" size={16} />
        </button>
        <span aria-hidden className="app-glass-divider" />
        <button
          aria-pressed={mode !== "plan"}
          className="app-pill-button app-pill-mode"
          onClick={() => {
            onMode(mode === "plan" ? "split" : "plan");
          }}
          title={t("workspace.open3d")}
          type="button"
        >
          {t("workspace.mode.3d")}
        </button>
      </div>
    </div>
  );
};
