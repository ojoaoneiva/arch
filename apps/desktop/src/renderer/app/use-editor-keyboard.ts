/**
 * Connects the command bar to the editor: commands activate tools (or flip toggles, or erase),
 * values go to the tool, Enter ends a sequence or repeats the last tool, and Esc ends what is in
 * progress and returns to Selecionar at once (doc 08 §2.2, M5B).
 */
import { useMemo } from "react";
import type { AppCommand, CommandRegistry } from "../commands/command-registry.ts";
import { useCommandLine } from "../commands/use-command-line.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import type { ActiveTool } from "./use-active-tool.ts";
import type { Toggles } from "./use-toggles.ts";

export interface EditorKeyboard {
  readonly session: EditorSession | undefined;
  readonly tool: ActiveTool;
  readonly toggles: Toggles;
}

/** Commands that act at once instead of starting a tool. */
const ACTIONS: Readonly<Record<string, (session: EditorSession) => void>> = {
  delete: (session) => {
    session.deleteSelection();
  },
  conceal: (session) => {
    session.conceal();
  },
  unconceal: (session) => {
    session.unconceal();
  },
  reveal: (session) => {
    session.toggleReveal();
  },
};

export const useEditorKeyboard = (registry: CommandRegistry, keyboard: EditorKeyboard): string => {
  const { session, tool, toggles } = keyboard;
  const handlers = useMemo(
    () => ({
      run: (command: AppCommand) => {
        const action = ACTIONS[command.id];
        if (command.toggle === true) toggles.flip(command.id);
        else if (action !== undefined) {
          if (session !== undefined) action(session);
        } else tool.activate(command);
      },
      value: (text: string) => {
        session?.typed(text);
      },
      confirm: () => {
        if (session?.finish() !== true) tool.repeat();
      },
      cancel: () => {
        session?.escape();
        tool.rest();
      },
      flip: () => session?.flip() === true,
    }),
    [session, tool, toggles],
  );
  return useCommandLine(registry, handlers);
};
