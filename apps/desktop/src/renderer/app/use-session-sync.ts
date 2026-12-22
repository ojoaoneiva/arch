/** Keeps the editor session in step with the interface: the active tool and the snap toggles. */
import { useEffect } from "react";
import type { EditorSession } from "../editor/editor-session.ts";

export const useSessionSync = (
  session: EditorSession | undefined,
  toolId: string | undefined,
  toggles: ReadonlySet<string>,
): void => {
  useEffect(() => {
    session?.activateTool(toolId);
  }, [session, toolId]);
  useEffect(() => {
    session?.setSnapOptions({ objects: toggles.has("snap"), ortho: toggles.has("ortho") });
  }, [session, toggles]);
};
