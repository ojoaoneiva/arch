/**
 * The workspace bound to the editor: the active tool's hint and the command bar over the plan,
 * the 3D view or both (M2.7), and the phase filter (M2.9).
 */
import { useState, type JSX } from "react";
import { PlanCanvas } from "../canvas/plan-canvas.tsx";
import { View3dCanvas } from "../canvas/view3d-canvas.tsx";
import { PHASE_FILTERS, phasesOf, type PhaseFilter } from "../editor/bim/phase-filter.ts";
import { INITIAL_VIEW3D, type View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { TextEntry } from "../layout/text-entry.tsx";
import { View3dBar } from "../layout/view3d-bar.tsx";
import { Workspace } from "../layout/workspace.tsx";
import { WorkspaceControls, type WorkspaceMode } from "../layout/workspace-controls.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export interface EditorWorkspaceProps {
  readonly session: EditorSession | undefined;
  readonly onRendererError: (message: string) => void;
  /** What is being typed in the command bar. */
  readonly commandText: string;
  /** A passing message (import or export outcome) shown instead of the hint. */
  readonly notice?: string | undefined;
}

interface ViewsProps {
  readonly session: EditorSession;
  readonly mode: WorkspaceMode;
  readonly onRendererError: (message: string) => void;
}

const Views = ({ session, mode, onRendererError }: ViewsProps): JSX.Element => {
  const [settings, setSettings] = useState<View3dSettings>(INITIAL_VIEW3D);
  return (
    <div className="app-workspace-views" data-mode={mode}>
      {mode === "3d" ? null : (
        <div className="app-workspace-pane">
          <PlanCanvas onRendererError={onRendererError} session={session} />
        </div>
      )}
      {mode === "plan" ? null : (
        <div className="app-workspace-pane">
          <View3dBar
            onChange={(patch) => {
              setSettings((current) => ({ ...current, ...patch }));
            }}
            settings={settings}
          />
          <View3dCanvas onRendererError={onRendererError} session={session} settings={settings} />
        </div>
      )}
    </div>
  );
};

interface ControlsProps {
  readonly session: EditorSession | undefined;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
}

/** Plan / 3D / split and the phase filter (the filter is interface state of the session). */
const Controls = ({ session, mode, onMode }: ControlsProps): JSX.Element => {
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>("all");
  return (
    <WorkspaceControls
      mode={mode}
      onMode={onMode}
      onPhaseFilter={(filter) => {
        const next = filter as PhaseFilter;
        setPhaseFilter(next);
        session?.setPhases(phasesOf(next));
      }}
      phaseFilter={phaseFilter}
      phaseFilters={PHASE_FILTERS}
    />
  );
};

export const EditorWorkspace = ({
  session,
  onRendererError,
  commandText,
  notice,
}: EditorWorkspaceProps): JSX.Element => {
  const t = useTranslate();
  const hintKey = useEditorValue(session, (state) => state.hintKey, "workspace.idle");
  const textEntry = useEditorValue(session, (state) => state.textEntry, false);
  const [mode, setMode] = useState<WorkspaceMode>("plan");
  return (
    <Workspace
      command={commandText}
      controls={<Controls mode={mode} onMode={setMode} session={session} />}
      hint={notice ?? t(hintKey)}
      scale="1:50"
    >
      {session === undefined ? null : (
        <Views mode={mode} onRendererError={onRendererError} session={session} />
      )}
      {session === undefined || !textEntry ? null : (
        <TextEntry
          onCancel={() => {
            session.escape();
          }}
          onSubmit={(text) => {
            session.enterText(text);
          }}
        />
      )}
    </Workspace>
  );
};
