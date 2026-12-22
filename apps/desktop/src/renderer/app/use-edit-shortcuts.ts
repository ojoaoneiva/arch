/** Wires Ctrl+Z/Y/S/O/N to the open project. Text fields keep their own undo. */
import { useEffect, useRef } from "react";
import { editActionFor, type EditAction } from "../commands/edit-shortcuts.ts";
import { isTyping } from "../commands/use-shortcuts.ts";

const TEXT_ACTIONS: ReadonlySet<EditAction> = new Set(["undo", "redo"]);

export const useEditShortcuts = (actions: Readonly<Record<EditAction, () => void>>): void => {
  const latest = useRef(actions);
  latest.current = actions;
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      const action = editActionFor(event);
      if (action === undefined) return;
      if (TEXT_ACTIONS.has(action) && isTyping(event.target)) return;
      event.preventDefault();
      latest.current[action]();
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, []);
};
