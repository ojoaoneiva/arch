/**
 * Groups commands into one undo step (doc 04): all apply or none does.
 * Because the model is immutable, a failure simply returns the error; the old model is untouched.
 */
import { err, ok } from "../result.ts";
import { emptyChanges, mergeChanges } from "./changes.ts";
import type { Command } from "./command.ts";

export const transaction = (label: string, commands: readonly Command[]): Command => ({
  type: `transaction:${label}`,
  apply: (model, context) => {
    if (commands.length === 0) return err({ code: "empty-transaction" });
    let current = model;
    let changes = emptyChanges();
    const inverses: Command[] = [];
    for (const command of commands) {
      const applied = command.apply(current, context);
      if (!applied.ok) return applied;
      current = applied.value.model;
      changes = mergeChanges(changes, applied.value.changes);
      inverses.unshift(applied.value.inverse);
    }
    return ok({ model: current, changes, inverse: transaction(label, inverses) });
  },
});
