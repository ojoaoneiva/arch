/**
 * Keeps the editor session in step with the interface: the active tool and the snap toggles,
 * and Selecionar again once a tool has finished what it inserts (M5B).
 */
import { useEffect, useRef } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { useEditorValue } from "./use-editor-value.ts";

/** Calls `rest` whenever the session reports a finished insertion. */
export const useRestWhenFinished = (session: EditorSession | undefined, rest: () => void): void => {
  const finished = useEditorValue(session, (state) => state.finished, 0);
  const seen = useRef(finished);
  useEffect(() => {
    if (finished === seen.current) return;
    seen.current = finished;
    rest();
  }, [finished, rest]);
};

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
    session?.setSeparators(toggles.has("separators"));
  }, [session, toggles]);
};
