/** Which tool is active; shortcuts activate, Esc ends (doc 08). Interface state only. */
import { useCallback, useState } from "react";
import type { AppCommand, CommandRegistry } from "../commands/command-registry.ts";
import { useShortcuts } from "../commands/use-shortcuts.ts";

export interface ActiveTool {
  readonly id: string | undefined;
  readonly command: AppCommand | undefined;
  readonly activate: (command: AppCommand) => void;
}

export const useActiveTool = (registry: CommandRegistry): ActiveTool => {
  const [id, setId] = useState<string | undefined>();
  const activate = useCallback((command: AppCommand) => {
    setId(command.id);
  }, []);
  const cancel = useCallback(() => {
    setId(undefined);
  }, []);
  useShortcuts(registry, activate, cancel);
  return { id, command: registry.all.find((c) => c.id === id), activate };
};
