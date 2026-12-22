/** Which tool is active, and the last one (Enter on an empty bar repeats it). Interface state. */
import { useCallback, useState } from "react";
import type { AppCommand, CommandRegistry } from "../commands/command-registry.ts";

/** Selecionar is on when no other tool is (design board, Modify column). */
export const RESTING_TOOL = "select";

export interface ActiveTool {
  readonly id: string | undefined;
  readonly command: AppCommand | undefined;
  readonly activate: (command: AppCommand) => void;
  /** Back to Selecionar (second Esc). */
  readonly rest: () => void;
  /** Runs the last tool again, if there was one. */
  readonly repeat: () => void;
}

export const useActiveTool = (registry: CommandRegistry): ActiveTool => {
  const [id, setId] = useState<string | undefined>(RESTING_TOOL);
  const [last, setLast] = useState<string | undefined>();
  const activate = useCallback((command: AppCommand) => {
    setId(command.id);
    if (command.id !== RESTING_TOOL) setLast(command.id);
  }, []);
  const rest = useCallback(() => {
    setId(RESTING_TOOL);
  }, []);
  const repeat = useCallback(() => {
    if (last !== undefined) setId(last);
  }, [last]);
  return { id, command: registry.get(id ?? ""), activate, rest, repeat };
};
