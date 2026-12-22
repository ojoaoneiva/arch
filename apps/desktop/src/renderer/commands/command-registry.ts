/**
 * Registry of interface commands (CLAUDE.md rule 4): the toolbar, the Modify column and keyboard
 * shortcuts are built from it, so adding a tool never means editing the layout components.
 */
import type { IconRef } from "../icons/icon-library.ts";

export interface AppCommand {
  readonly id: string;
  /** i18n key of the label (rule 6: no literal text). */
  readonly labelKey: string;
  readonly icon: IconRef;
  /** Revit/AutoCAD-style key sequence, e.g. "LI" (doc 08, shortcuts). */
  readonly shortcut?: string;
  /** Other sequences for the same command (the AutoCAD spelling next to the Revit one). */
  readonly aliases?: readonly string[];
  /** On/off state (Snap, Orto) instead of a tool. */
  readonly toggle?: boolean;
}

/** A toolbar button that opens a menu of variants (e.g. Linha ▾: Linha, Polilinha, Arco...). */
export interface CommandMenu {
  readonly id: string;
  readonly labelKey: string;
  readonly icon: IconRef;
  readonly commands: readonly string[];
}

/** One slot of a bar: a command id, or a menu of command ids. */
export type BarEntry = string | CommandMenu;

/** A bar is a list of groups separated by thin dividers. */
export type BarLayout = readonly (readonly BarEntry[])[];

export interface CommandRegistry {
  readonly all: readonly AppCommand[];
  readonly get: (id: string) => AppCommand | undefined;
  readonly byShortcut: (sequence: string) => AppCommand | undefined;
  /** Commands with a sequence that starts with `prefix` (suggestions, uniqueness). */
  readonly withPrefix: (prefix: string) => readonly AppCommand[];
}

/** Every key sequence of a command, upper case. */
export const sequencesOf = (command: AppCommand): readonly string[] =>
  [command.shortcut, ...(command.aliases ?? [])].flatMap((s) =>
    s === undefined ? [] : [s.toUpperCase()],
  );

/** "LI L" → shortcut LI, alias L: how the command tables spell their sequences. */
export const withSequences = (command: AppCommand, sequences: string | undefined): AppCommand => {
  const [shortcut, ...aliases] = (sequences ?? "").split(" ").filter((s) => s !== "");
  if (shortcut === undefined) return command;
  return aliases.length === 0 ? { ...command, shortcut } : { ...command, shortcut, aliases };
};

export const createCommandRegistry = (commands: readonly AppCommand[]): CommandRegistry => {
  const byId = new Map<string, AppCommand>();
  const shortcuts = new Map<string, AppCommand>();
  for (const command of commands) {
    if (byId.has(command.id)) throw new Error(`duplicate command ${command.id}`);
    byId.set(command.id, command);
    for (const key of sequencesOf(command)) {
      if (shortcuts.has(key)) throw new Error(`duplicate shortcut ${key}`);
      shortcuts.set(key, command);
    }
  }
  return {
    all: commands,
    get: (id) => byId.get(id),
    byShortcut: (sequence) => shortcuts.get(sequence.toUpperCase()),
    withPrefix: (prefix) => {
      const key = prefix.toUpperCase();
      return commands.filter((c) => sequencesOf(c).some((s) => s.startsWith(key)));
    },
  };
};

/** Every command id a layout refers to, in order (menus expanded). */
export const layoutCommandIds = (layout: BarLayout): readonly string[] =>
  layout.flat().flatMap((entry) => (typeof entry === "string" ? [entry] : entry.commands));
