/**
 * The command bar (doc 08 §2.2): what is typed outside text fields goes here.
 * - Letters form a command sequence; it runs at once when no other sequence starts with it
 *   (Revit style), otherwise on Space or Enter (AutoCAD style).
 * - Digits and , . ; < - form a value for the active tool (a length, "1200<90", "300;400").
 * - Space or Enter on an empty bar confirms: it ends the tool's sequence or repeats the last
 *   command. Esc clears the bar first, then cancels. Pure, so it is tested without a DOM.
 */
import { sequencesOf, type AppCommand, type CommandRegistry } from "./command-registry.ts";

export type LineEffect =
  | { readonly kind: "none" }
  | { readonly kind: "run"; readonly command: AppCommand }
  | { readonly kind: "value"; readonly text: string }
  | { readonly kind: "confirm" }
  | { readonly kind: "cancel" };

export interface LineStep {
  readonly text: string;
  readonly effect: LineEffect;
}

const NONE: LineEffect = { kind: "none" };
const VALUE_KEY = /^[\d.,;<+-]$/;
const LETTER = /^[a-z]$/i;

const isValue = (text: string): boolean => text !== "" && VALUE_KEY.test(text[0] as string);

const letter = (registry: CommandRegistry, text: string, key: string): LineStep => {
  if (isValue(text)) return { text, effect: NONE };
  const typed = `${text}${key.toUpperCase()}`;
  const exact = registry.byShortcut(typed);
  const longer = registry
    .withPrefix(typed)
    .some((c) => sequencesOf(c).some((s) => s.startsWith(typed) && s !== typed));
  if (exact !== undefined && !longer) return { text: "", effect: { kind: "run", command: exact } };
  return { text: typed, effect: NONE };
};

const submit = (registry: CommandRegistry, text: string): LineStep => {
  if (text === "") return { text, effect: { kind: "confirm" } };
  if (isValue(text)) return { text: "", effect: { kind: "value", text } };
  const command = registry.byShortcut(text);
  return { text: "", effect: command === undefined ? NONE : { kind: "run", command } };
};

export const feedLine = (registry: CommandRegistry, text: string, key: string): LineStep => {
  if (key === "Escape")
    return text === "" ? { text, effect: { kind: "cancel" } } : { text: "", effect: NONE };
  if (key === "Enter" || key === " ") return submit(registry, text);
  if (key === "Backspace") return { text: text.slice(0, -1), effect: NONE };
  if (LETTER.test(key)) return letter(registry, text, key);
  if (VALUE_KEY.test(key) && (text === "" || isValue(text))) {
    return { text: `${text}${key}`, effect: NONE };
  }
  return { text, effect: NONE };
};

/** Commands whose sequences start with the typed letters, for the bar's suggestions. */
export const suggestions = (registry: CommandRegistry, text: string): readonly AppCommand[] =>
  text === "" || isValue(text) ? [] : registry.withPrefix(text).slice(0, 6);
