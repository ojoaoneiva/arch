/** The glass pill's controls (M2.7, M2.9): plan, 3D or both side by side, and the phase filter. */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export const WORKSPACE_MODES = ["plan", "3d", "split"] as const;
export type WorkspaceMode = (typeof WORKSPACE_MODES)[number];

export interface WorkspaceControlsProps {
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly phaseFilter: string;
  readonly phaseFilters: readonly string[];
  readonly onPhaseFilter: (filter: string) => void;
}

export const WorkspaceControls = (props: WorkspaceControlsProps): JSX.Element => {
  const t = useTranslate();
  return (
    <>
      {WORKSPACE_MODES.map((mode) => (
        <button
          aria-pressed={props.mode === mode}
          className="app-pill-button app-pill-mode"
          key={mode}
          onClick={() => {
            props.onMode(mode);
          }}
          type="button"
        >
          {t(`workspace.mode.${mode}`)}
        </button>
      ))}
      <span aria-hidden="true" className="app-pill-divider" />
      <select
        aria-label={t("workspace.phases")}
        className="app-pill-select"
        onChange={(event) => {
          props.onPhaseFilter(event.currentTarget.value);
        }}
        value={props.phaseFilter}
      >
        {props.phaseFilters.map((filter) => (
          <option key={filter} value={filter}>
            {t(`workspace.phaseFilter.${filter}`)}
          </option>
        ))}
      </select>
    </>
  );
};
