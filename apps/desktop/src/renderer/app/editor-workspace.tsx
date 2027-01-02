/**
 * The workspace bound to the editor: the active tool's hint and the command bar over the plan,
 * the 3D view or both side by side (M2.7), each with its own floating controls (M5B).
 */
import { DEFAULT_VIEW_SCALE } from "@grafita/core";
import { useCallback, useEffect, useState, type JSX } from "react";
import { PlanCanvas } from "../canvas/plan-canvas.tsx";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { TextEntry } from "../layout/text-entry.tsx";
import { Workspace } from "../layout/workspace.tsx";
import { WorkspaceControls, type WorkspaceMode } from "../layout/workspace-controls.tsx";
import { RevealContainer } from "./conceal-containers.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { useOpenScene, View3dPane } from "./view3d-pane.tsx";

export interface EditorWorkspaceProps {
  readonly session: EditorSession | undefined;
  readonly onRendererError: (message: string) => void;
  /** What is being typed in the command bar. */
  readonly commandText: string;
  /** A passing message (import or export outcome) shown instead of the hint. */
  readonly notice?: string | undefined;
  /** i18n key of the active tool's name; none for Selecionar. */
  readonly toolLabelKey?: string | undefined;
  /** Saves a photo of the 3D view. */
  readonly onPhoto?: (png: Uint8Array) => void;
  /** Counts the requests for a picture from the File menu; each new one takes a picture. */
  readonly photoRequest?: number;
}

interface ViewsProps {
  readonly session: EditorSession;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onRendererError: (message: string) => void;
  readonly onPhoto?: ((png: Uint8Array) => void) | undefined;
  readonly photoPending?: boolean | undefined;
  readonly onPhotoTaken?: (() => void) | undefined;
}

const PlanPane = ({ session, mode, onMode, onRendererError }: ViewsProps): JSX.Element => {
  const [fit, setFit] = useState(0);
  return (
    <div className="app-workspace-pane">
      <PlanCanvas fit={fit} onRendererError={onRendererError} session={session} />
      <RevealContainer pane="plan" session={session} />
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

const Views = (props: ViewsProps): JSX.Element => {
  // Opening a saved 3D view (navigator, tab, Câmera) shows the 3D view (M5B.3).
  const scene = useOpenScene(props.session);
  const target = useEditorValue(props.session, (s) => s.target, props.session.state().target);
  const opened = target.kind === "view" ? target.id : target.kind;
  const { onMode, mode } = props;
  useEffect(() => {
    if (scene !== undefined) onMode("3d");
  }, [scene?.id, onMode]);
  // Opening a plan, section or elevation tab over the full 3D view shows it (M5C.10: the tab
  // read "Corte A" while the 3D view still filled the workspace).
  useEffect(() => {
    if (scene === undefined && mode === "3d") onMode("plan");
    // Only when another tab opens: the 3D button may still show the 3D view of the plan.
  }, [opened]);
  return (
    <div className="app-workspace-views" data-mode={props.mode}>
      {props.mode === "3d" ? null : <PlanPane {...props} />}
      {props.mode === "plan" ? null : <View3dPane {...props} />}
    </div>
  );
};

/** A picture asked from the File menu waits until the 3D view, opened for it, takes it. */
const usePhotoMode = (
  request: number | undefined,
  setMode: (next: (mode: WorkspaceMode) => WorkspaceMode) => void,
): { readonly photoPending: boolean; readonly onPhotoTaken: () => void } => {
  const [handled, setHandled] = useState(0);
  const photoPending = (request ?? 0) > handled;
  const onPhotoTaken = useCallback(() => {
    setHandled(request ?? 0);
  }, [request]);
  useEffect(() => {
    if (photoPending) setMode((current) => (current === "plan" ? "split" : current));
  }, [photoPending, setMode]);
  return { photoPending, onPhotoTaken };
};

/** A level to see alone (M10.20) opens the 3D view when only the plan shows. */
const useIsolation = (
  session: EditorSession | undefined,
  setMode: (next: (mode: WorkspaceMode) => WorkspaceMode) => void,
): void => {
  const asked = useEditorValue(session, (s) => s.space.asked, undefined);
  useEffect(() => {
    if (asked !== undefined) setMode((current) => (current === "plan" ? "split" : current));
  }, [asked, setMode]);
};

/** The open view's scale, for the legend (M5C.11); a level's plan is drawn at 1:50. */
const useViewScale = (session: EditorSession | undefined): number =>
  useEditorValue(
    session,
    (s) => (s.target.kind === "view" ? s.model.views.get(s.target.id)?.scale : undefined),
    undefined,
  ) ?? DEFAULT_VIEW_SCALE;

export const EditorWorkspace = ({
  session,
  onRendererError,
  commandText,
  notice,
  toolLabelKey,
  onPhoto,
  photoRequest,
}: EditorWorkspaceProps): JSX.Element => {
  const t = useTranslate();
  const hintKey = useEditorValue(session, (state) => state.hintKey, "workspace.idle");
  const textEntry = useEditorValue(session, (state) => state.textEntry, false);
  const textValue = useEditorValue(session, (state) => state.textValue, "");
  const [mode, setMode] = useState<WorkspaceMode>("plan");
  const viewScale = useViewScale(session);
  useIsolation(session, setMode);
  const { photoPending, onPhotoTaken } = usePhotoMode(photoRequest, setMode);
  return (
    <Workspace
      command={commandText}
      hint={notice ?? t(hintKey)}
      hintTitle={notice === undefined && toolLabelKey !== undefined ? t(toolLabelKey) : undefined}
      scale={mode === "3d" ? undefined : `1:${String(viewScale)}`}
    >
      {session === undefined ? null : (
        <Views
          mode={mode}
          onMode={setMode}
          onPhoto={onPhoto}
          onPhotoTaken={onPhotoTaken}
          photoPending={photoPending}
          onRendererError={onRendererError}
          session={session}
        />
      )}
      {session === undefined || !textEntry ? null : (
        <TextEntry
          initial={textValue}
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
