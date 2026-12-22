/** The workspace bound to the editor: the active tool's hint and the command bar over the plan canvas. */
import type { JSX } from "react";
import { PlanCanvas } from "../canvas/plan-canvas.tsx";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { TextEntry } from "../layout/text-entry.tsx";
import { Workspace } from "../layout/workspace.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export interface EditorWorkspaceProps {
  readonly session: EditorSession | undefined;
  readonly onRendererError: (message: string) => void;
  /** What is being typed in the command bar. */
  readonly commandText: string;
  /** A passing message (import or export outcome) shown instead of the hint. */
  readonly notice?: string | undefined;
}

export const EditorWorkspace = ({
  session,
  onRendererError,
  commandText,
  notice,
}: EditorWorkspaceProps): JSX.Element => {
  const t = useTranslate();
  const hintKey = useEditorValue(session, (state) => state.hintKey, "workspace.idle");
  const textEntry = useEditorValue(session, (state) => state.textEntry, false);
  return (
    <Workspace command={commandText} hint={notice ?? t(hintKey)} scale="1:50">
      {session === undefined ? null : (
        <PlanCanvas onRendererError={onRendererError} session={session} />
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
