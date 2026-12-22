/**
 * An open project in memory: current model, undo/redo history and change events.
 * One instance per open project, created at the app's composition root (no global state).
 */
import type { ChangeSet } from "./commands/changes.ts";
import type { Command, CommandContext, CommandError } from "./commands/command.ts";
import { createHistory } from "./history.ts";
import type { Model } from "./model/model.ts";
import { err, ok, type Result } from "./result.ts";

export type ChangeSource = "execute" | "undo" | "redo";
export type ChangeListener = (event: {
  readonly model: Model;
  readonly changes: ChangeSet;
  readonly source: ChangeSource;
}) => void;

export interface ProjectDocument {
  readonly model: () => Model;
  readonly execute: (command: Command) => Result<ChangeSet, CommandError>;
  readonly undo: () => Result<ChangeSet, CommandError | { readonly code: "nothing-to-undo" }>;
  readonly redo: () => Result<ChangeSet, CommandError | { readonly code: "nothing-to-redo" }>;
  readonly canUndo: () => boolean;
  readonly canRedo: () => boolean;
  readonly subscribe: (listener: ChangeListener) => () => void;
}

export const createDocument = (initial: Model, context: CommandContext): ProjectDocument => {
  let model = initial;
  const history = createHistory();
  const listeners = new Set<ChangeListener>();

  const run = (
    command: Command,
    source: ChangeSource,
  ): Result<{ changes: ChangeSet; inverse: Command }, CommandError> => {
    const applied = command.apply(model, context);
    if (!applied.ok) return applied;
    model = applied.value.model;
    for (const listener of listeners) {
      listener({ model, changes: applied.value.changes, source });
    }
    return ok({ changes: applied.value.changes, inverse: applied.value.inverse });
  };

  return {
    model: () => model,
    execute: (command) => {
      const result = run(command, "execute");
      if (!result.ok) return result;
      history.record(result.value.inverse);
      return ok(result.value.changes);
    },
    undo: () => {
      const inverse = history.nextUndo();
      if (inverse === undefined) return err({ code: "nothing-to-undo" });
      const result = run(inverse, "undo");
      if (!result.ok) return result;
      history.commitUndo(result.value.inverse);
      return ok(result.value.changes);
    },
    redo: () => {
      const command = history.nextRedo();
      if (command === undefined) return err({ code: "nothing-to-redo" });
      const result = run(command, "redo");
      if (!result.ok) return result;
      history.commitRedo(result.value.inverse);
      return ok(result.value.changes);
    },
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
