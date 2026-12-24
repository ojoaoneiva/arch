/**
 * Feeds the keyboard (outside text fields) to the command bar and reports what it means.
 * F3 and F8 flip Snap and Orto; Delete erases the selection (doc 08 §2.2).
 */
import { useEffect, useRef, useState } from "react";
import { feedLine, type LineEffect } from "./command-line.ts";
import type { AppCommand, CommandRegistry } from "./command-registry.ts";

/**
 * Whether the text keys (undo, copy, paste...) belong to the focused field: a text area or an
 * editable block, or a text input whose text changed since it was shown. A list, a choice, a
 * button or a confirmed input leaves them to the project.
 */
export const isEditingText = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && target.value !== target.defaultValue;
};

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export interface CommandLineHandlers {
  readonly run: (command: AppCommand) => void;
  readonly value: (text: string) => void;
  readonly confirm: () => void;
  readonly cancel: () => void;
  /** Space on an empty bar, before it confirms: true when something was flipped (M5B.12). */
  readonly flip?: () => boolean;
}

const dispatch = (effect: LineEffect, handlers: CommandLineHandlers): void => {
  if (effect.kind === "run") handlers.run(effect.command);
  else if (effect.kind === "value") handlers.value(effect.text);
  else if (effect.kind === "confirm") handlers.confirm();
  else if (effect.kind === "cancel") handlers.cancel();
};

/** Function keys and Delete map straight to commands, without the bar. */
const DIRECT_KEYS: Readonly<Record<string, string>> = { F3: "snap", F8: "ortho", Delete: "delete" };

interface Line {
  readonly text: string;
  readonly handlers: CommandLineHandlers;
}

/** One key: a direct command, a flip (Space on an empty bar) or the bar; the new text. */
const keyOf = (registry: CommandRegistry, event: KeyboardEvent, current: Line): string => {
  const direct = registry.get(DIRECT_KEYS[event.key] ?? "");
  if (direct !== undefined) {
    event.preventDefault();
    current.handlers.run(direct);
    return current.text;
  }
  if (event.key === " " && current.text === "" && current.handlers.flip?.() === true) {
    event.preventDefault();
    return current.text;
  }
  const step = feedLine(registry, current.text, event.key);
  if (event.key === " " || event.key === "Backspace") event.preventDefault();
  dispatch(step.effect, current.handlers);
  return step.text;
};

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
      const text = keyOf(registry, event, current);
      if (text === current.text) return;
      latest.current = { ...current, text };
      setText(text);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, [registry]);
  return text;
};
