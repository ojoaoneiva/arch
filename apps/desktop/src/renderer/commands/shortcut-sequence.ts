/**
 * Revit/AutoCAD-style shortcuts: letters typed in quick succession form a sequence ("L", "LI").
 * Pure state machine so it can be tested without a DOM.
 */
import type { AppCommand, CommandRegistry } from "./command-registry.ts";

export const SEQUENCE_TIMEOUT_MS = 900;

export interface SequenceState {
  readonly typed: string;
  readonly at: number;
}

export const EMPTY_SEQUENCE: SequenceState = { typed: "", at: 0 };

export interface SequenceStep {
  readonly state: SequenceState;
  readonly command?: AppCommand;
}

/** Feeds one key. Esc and non-letters reset; a full match fires and resets. */
export const feedKey = (
  registry: CommandRegistry,
  state: SequenceState,
  key: string,
  now: number,
): SequenceStep => {
  if (!/^[a-z]$/i.test(key)) return { state: EMPTY_SEQUENCE };
  const fresh = now - state.at > SEQUENCE_TIMEOUT_MS ? "" : state.typed;
  const typed = `${fresh}${key.toUpperCase()}`;
  const command = registry.byShortcut(typed);
  if (command !== undefined) return { state: EMPTY_SEQUENCE, command };
  const isPrefix = registry.all.some((c) => c.shortcut?.toUpperCase().startsWith(typed) === true);
  return { state: isPrefix ? { typed, at: now } : EMPTY_SEQUENCE };
};
