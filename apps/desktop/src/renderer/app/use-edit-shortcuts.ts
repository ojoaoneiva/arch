/**
 * Wires Ctrl+Z/Y/S/O/N/A/C/X/V/D to the open project (M5C.2). A text field keeps these keys only
 * while its text is being edited: after a value is confirmed, or in a list, a choice or a
 * button, they go to the project, so Ctrl+Z undoes the change just made in Properties.
 */
import { useEffect, useRef } from "react";
import { editActionFor, type EditAction } from "../commands/edit-shortcuts.ts";
import { isEditingText } from "../commands/use-command-line.ts";

const TEXT_ACTIONS: ReadonlySet<EditAction> = new Set([
  "undo",
  "redo",
  "selectAll",
  "copy",
  "cut",
  "paste",
]);

export const useEditShortcuts = (actions: Readonly<Record<EditAction, () => void>>): void => {
  const latest = useRef(actions);
  latest.current = actions;
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      const action = editActionFor(event);
      if (action === undefined) return;
      if (TEXT_ACTIONS.has(action) && isEditingText(event.target)) return;
      event.preventDefault();
      latest.current[action]();
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, []);
};
