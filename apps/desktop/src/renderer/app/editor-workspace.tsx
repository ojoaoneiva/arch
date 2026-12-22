/** The workspace bound to the editor: the active tool's hint over the plan canvas. */
import type { JSX } from "react";
import { PlanCanvas } from "../canvas/plan-canvas.tsx";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { Workspace } from "../layout/workspace.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export interface EditorWorkspaceProps {
  readonly session: EditorSession | undefined;
  readonly onRendererError: (message: string) => void;
}

export const EditorWorkspace = ({
  session,
  onRendererError,
}: EditorWorkspaceProps): JSX.Element => {
  const t = useTranslate();
  const hintKey = useEditorValue(session, (state) => state.hintKey, "workspace.idle");
  return (
    <Workspace hint={t(hintKey)} scale="1:50">
      {session === undefined ? null : (
        <PlanCanvas onRendererError={onRendererError} session={session} />
      )}
    </Workspace>
  );
};
