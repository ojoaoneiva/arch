import { describe, expect, it, vi } from "vitest";
import { addElement } from "./commands/element-commands.ts";
import { addLevel } from "./commands/level-commands.ts";
import { transaction } from "./commands/transaction.ts";
import { createDocument } from "./document.ts";
import { box, emptyModel, level, testContext, uid } from "./testing/support.ts";

const L1 = uid(1);
const E1 = uid(11);

describe("project document (history and events)", () => {
  it("executes, undoes and redoes, emitting change events", () => {
    const doc = createDocument(emptyModel(), testContext());
    const listener = vi.fn();
    const unsubscribe = doc.subscribe(listener);

    expect(doc.execute(addLevel(level(L1))).ok).toBe(true);
    expect(doc.execute(addElement(box(E1, L1))).ok).toBe(true);
    expect(doc.model().elements.size).toBe(1);
    expect(doc.canUndo()).toBe(true);

    expect(doc.undo().ok).toBe(true);
    expect(doc.model().elements.size).toBe(0);
    expect(doc.canRedo()).toBe(true);
    expect(doc.redo().ok).toBe(true);
    expect(doc.model().elements.size).toBe(1);

    expect(listener.mock.calls.map(([e]) => (e as { source: string }).source)).toEqual([
      "execute",
      "execute",
      "undo",
      "redo",
    ]);
    unsubscribe();
    doc.undo();
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it("a transaction is a single undo step", () => {
    const doc = createDocument(emptyModel(), testContext());
    doc.execute(transaction("place", [addLevel(level(L1)), addElement(box(E1, L1))]));
    expect(doc.undo().ok).toBe(true);
    expect(doc.model().levels.size).toBe(0);
    expect(doc.canUndo()).toBe(false);
  });

  it("clears redo on a new command and reports empty stacks", () => {
    const doc = createDocument(emptyModel(), testContext());
    const undo = doc.undo();
    expect(!undo.ok && undo.error.code).toBe("nothing-to-undo");
    const redo = doc.redo();
    expect(!redo.ok && redo.error.code).toBe("nothing-to-redo");
    doc.execute(addLevel(level(L1)));
    doc.undo();
    doc.execute(addLevel(level(uid(2))));
    expect(doc.canRedo()).toBe(false);
  });

  it("failed commands change nothing and emit nothing", () => {
    const doc = createDocument(emptyModel(), testContext());
    const listener = vi.fn();
    doc.subscribe(listener);
    const r = doc.execute(addElement(box(E1, L1)));
    expect(r.ok).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(doc.canUndo()).toBe(false);
  });
});
