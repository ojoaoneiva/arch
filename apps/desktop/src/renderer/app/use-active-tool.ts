/** Which tool is active; shortcuts activate, Esc returns to Select (doc 08). Interface state only. */
import { useCallback, useState } from "react";
import type { AppCommand, CommandRegistry } from "../commands/command-registry.ts";
import { useShortcuts } from "../commands/use-shortcuts.ts";

/** Selecionar is on when no other tool is (design board, Modify column). */
export const RESTING_TOOL = "select";

export interface ActiveTool {
  readonly id: string | undefined;
  readonly command: AppCommand | undefined;
  readonly activate: (command: AppCommand) => void;
}

export const useActiveTool = (registry: CommandRegistry): ActiveTool => {
  const [id, setId] = useState<string | undefined>(RESTING_TOOL);
  const activate = useCallback((command: AppCommand) => {
    setId(command.id);
  }, []);
  const cancel = useCallback(() => {
    setId(RESTING_TOOL);
  }, []);
  useShortcuts(registry, activate, cancel);
  return { id, command: registry.all.find((c) => c.id === id), activate };
};
