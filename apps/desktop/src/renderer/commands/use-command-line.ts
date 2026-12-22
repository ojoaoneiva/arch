/**
 * Feeds the keyboard (outside text fields) to the command bar and reports what it means.
 * F3 and F8 flip Snap and Orto; Delete erases the selection (doc 08 §2.2).
 */
import { useEffect, useRef, useState } from "react";
import { feedLine, type LineEffect } from "./command-line.ts";
import type { AppCommand, CommandRegistry } from "./command-registry.ts";

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export interface CommandLineHandlers {
  readonly run: (command: AppCommand) => void;
  readonly value: (text: string) => void;
  readonly confirm: () => void;
  readonly cancel: () => void;
}

const dispatch = (effect: LineEffect, handlers: CommandLineHandlers): void => {
  if (effect.kind === "run") handlers.run(effect.command);
  else if (effect.kind === "value") handlers.value(effect.text);
  else if (effect.kind === "confirm") handlers.confirm();
  else if (effect.kind === "cancel") handlers.cancel();
};

/** Function keys and Delete map straight to commands, without the bar. */
const DIRECT_KEYS: Readonly<Record<string, string>> = { F3: "snap", F8: "ortho", Delete: "delete" };

export const useCommandLine = (
  registry: CommandRegistry,
  handlers: CommandLineHandlers,
): string => {
  const [text, setText] = useState("");
  const latest = useRef({ text, handlers });
  latest.current = { text, handlers };
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      const current = latest.current;
      const direct = registry.get(DIRECT_KEYS[event.key] ?? "");
      if (direct !== undefined) {
        event.preventDefault();
        current.handlers.run(direct);
        return;
      }
      const step = feedLine(registry, current.text, event.key);
      if (event.key === " " || event.key === "Backspace") event.preventDefault();
      latest.current = { ...current, text: step.text };
      setText(step.text);
      dispatch(step.effect, current.handlers);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, [registry]);
  return text;
};
