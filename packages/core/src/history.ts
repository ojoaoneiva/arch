/**
 * Undo/redo stacks of a ProjectDocument. Holds inverse commands only; never touches the model.
 */
import type { Command } from "./commands/command.ts";

export interface History {
  /** A new command ran: remember its inverse and drop the redo branch. */
  readonly record: (inverse: Command) => void;
  readonly nextUndo: () => Command | undefined;
  readonly nextRedo: () => Command | undefined;
  /** The undo ran: its own inverse becomes the next redo. */
  readonly commitUndo: (redo: Command) => void;
  /** The redo ran: its own inverse becomes the next undo. */
  readonly commitRedo: (undo: Command) => void;
  readonly canUndo: () => boolean;
  readonly canRedo: () => boolean;
}

export const createHistory = (): History => {
  let undoStack: readonly Command[] = [];
  let redoStack: readonly Command[] = [];
  return {
    record: (inverse) => {
      undoStack = [...undoStack, inverse];
      redoStack = [];
    },
    nextUndo: () => undoStack.at(-1),
    nextRedo: () => redoStack.at(-1),
    commitUndo: (redo) => {
      undoStack = undoStack.slice(0, -1);
      redoStack = [...redoStack, redo];
    },
    commitRedo: (undo) => {
      redoStack = redoStack.slice(0, -1);
      undoStack = [...undoStack, undo];
    },
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
  };
};
