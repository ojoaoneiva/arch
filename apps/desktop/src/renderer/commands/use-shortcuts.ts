/** Listens to the keyboard outside text fields and runs registered shortcut sequences. */
import { useEffect, useRef } from "react";
import type { AppCommand, CommandRegistry } from "./command-registry.ts";
import { EMPTY_SEQUENCE, feedKey } from "./shortcut-sequence.ts";

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export const useShortcuts = (
  registry: CommandRegistry,
  onCommand: (command: AppCommand) => void,
  onCancel: () => void,
): void => {
  const state = useRef(EMPTY_SEQUENCE);
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      // Esc ends the current sequence and keeps what was done (doc 08).
      if (event.key === "Escape") onCancel();
      const step = feedKey(registry, state.current, event.key, event.timeStamp);
      state.current = step.state;
      if (step.command !== undefined) onCommand(step.command);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, [registry, onCommand, onCancel]);
};
