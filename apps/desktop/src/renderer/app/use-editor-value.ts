/**
 * Reads one value of the editor state. Components re-render only when that value changes, so
 * the layout does not repaint on every cursor move (only the canvas reads the scene).
 */
import { useSyncExternalStore } from "react";
import type { EditorSession, EditorState } from "../editor/editor-session.ts";

const noSubscribe = (): (() => void) => () => undefined;

export const useEditorValue = <T>(
  session: EditorSession | undefined,
  select: (state: EditorState) => T,
  fallback: T,
): T =>
  useSyncExternalStore(session?.subscribe ?? noSubscribe, () =>
    session === undefined ? fallback : select(session.state()),
  );
