/**
 * Registry of interface commands (CLAUDE.md rule 4): the toolbar, the Modify column and keyboard
 * shortcuts are built from it, so adding a tool never means editing the layout.
 */
import type { IconName } from "../icons/icon-set.ts";

export type CommandGroup =
  "building" | "openings" | "spaces" | "library" | "drawing" | "modify" | "toggles";

export interface AppCommand {
  readonly id: string;
  /** i18n key of the label (rule 6: no literal text). */
  readonly labelKey: string;
  readonly icon: IconName;
  readonly group: CommandGroup;
  /** Revit/AutoCAD-style key sequence, e.g. "LI" (doc 08, shortcuts). */
  readonly shortcut?: string;
}

export interface CommandRegistry {
  readonly all: readonly AppCommand[];
  readonly inGroup: (group: CommandGroup) => readonly AppCommand[];
  readonly byShortcut: (sequence: string) => AppCommand | undefined;
}

export const createCommandRegistry = (commands: readonly AppCommand[]): CommandRegistry => {
  const ids = new Set<string>();
  const shortcuts = new Map<string, AppCommand>();
  for (const command of commands) {
    if (ids.has(command.id)) throw new Error(`duplicate command ${command.id}`);
    ids.add(command.id);
    if (command.shortcut === undefined) continue;
    const key = command.shortcut.toUpperCase();
    if (shortcuts.has(key)) throw new Error(`duplicate shortcut ${key}`);
    shortcuts.set(key, command);
  }
  return {
    all: commands,
    inGroup: (group) => commands.filter((command) => command.group === group),
    byShortcut: (sequence) => shortcuts.get(sequence.toUpperCase()),
  };
};
