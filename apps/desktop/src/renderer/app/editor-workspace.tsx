/**
 * The workspace bound to the editor: the active tool's hint and the command bar over the plan,
 * the 3D view or both side by side (M2.7), each with its own floating controls (M5B).
 */
import { useState, type JSX } from "react";
import { PlanCanvas } from "../canvas/plan-canvas.tsx";
import { View3dCanvas } from "../canvas/view3d-canvas.tsx";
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
  /** i18n key of the active tool's name; none for Selecionar. */
  readonly toolLabelKey?: string | undefined;
}

interface ViewsProps {
  readonly session: EditorSession;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onRendererError: (message: string) => void;
}

const PlanPane = ({ session, mode, onMode, onRendererError }: ViewsProps): JSX.Element => {
  const [fit, setFit] = useState(0);
  return (
    <div className="app-workspace-pane">
      <PlanCanvas fit={fit} onRendererError={onRendererError} session={session} />
      <WorkspaceControls
        mode={mode}
        onFit={() => {
          setFit((n) => n + 1);
        }}
        onMode={onMode}
      />
    </div>
  );
};

const View3dPane = ({ session, mode, onMode, onRendererError }: ViewsProps): JSX.Element => {
  const [settings, setSettings] = useState<View3dSettings>(INITIAL_VIEW3D);
  return (
    <div className="app-workspace-pane">
      <View3dCanvas onRendererError={onRendererError} session={session} settings={settings} />
      <View3dBar
        full={mode === "3d"}
        onChange={(patch) => {
          setSettings((current) => ({ ...current, ...patch }));
        }}
        onClose={() => {
          onMode("plan");
        }}
        onExpand={() => {
          onMode(mode === "3d" ? "split" : "3d");
        }}
        settings={settings}
      />
    </div>
  );
};

const Views = (props: ViewsProps): JSX.Element => (
  <div className="app-workspace-views" data-mode={props.mode}>
    {props.mode === "3d" ? null : <PlanPane {...props} />}
    {props.mode === "plan" ? null : <View3dPane {...props} />}
  </div>
);

export const EditorWorkspace = ({
  session,
  onRendererError,
  commandText,
  notice,
  toolLabelKey,
}: EditorWorkspaceProps): JSX.Element => {
  const t = useTranslate();
  const hintKey = useEditorValue(session, (state) => state.hintKey, "workspace.idle");
  const textEntry = useEditorValue(session, (state) => state.textEntry, false);
  const [mode, setMode] = useState<WorkspaceMode>("plan");
  return (
    <Workspace
      command={commandText}
      hint={notice ?? t(hintKey)}
      hintTitle={notice === undefined && toolLabelKey !== undefined ? t(toolLabelKey) : undefined}
      scale={mode === "3d" ? undefined : "1:50"}
    >
      {session === undefined ? null : (
        <Views mode={mode} onMode={setMode} onRendererError={onRendererError} session={session} />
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
