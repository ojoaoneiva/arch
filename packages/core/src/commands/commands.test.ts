import { describe, expect, it } from "vitest";
import type { ElementId, LevelId } from "../ids.ts";
import { box, emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { mm } from "../units.ts";
import type { Command } from "./command.ts";
import { addElement, removeElement, setElementProps } from "./element-commands.ts";
import { addLevel, removeLevel, updateLevel } from "./level-commands.ts";
import { transaction } from "./transaction.ts";
import type { Model } from "../model/model.ts";

const ctx = testContext();
const L1 = uid(1);
const L2 = uid(2);
const E1 = uid(11);

const applyOk = (model: Model, command: Command) => {
  const r = command.apply(model, ctx);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};
const errorCode = (model: Model, command: Command): string => {
  const r = command.apply(model, ctx);
  return r.ok ? "ok" : r.error.code;
};

describe("level commands", () => {
  it("adds, updates and removes a level, reporting changes", () => {
    const a = applyOk(emptyModel(), addLevel(level(L1, 0, "Térreo")));
    expect(a.changes.levels.added).toEqual([L1]);
    const u = applyOk(a.model, updateLevel(L1 as LevelId, { elevation: mm(3000) }));
    expect(u.model.levels.get(L1 as LevelId)?.elevation).toBe(3000);
    expect(u.changes.levels.updated).toEqual([L1]);
    const r = applyOk(u.model, removeLevel(L1 as LevelId));
    expect(r.model.levels.size).toBe(0);
    expect(r.changes.levels.removed).toEqual([L1]);
  });

  it("rejects duplicates, missing levels, invalid input and levels in use", () => {
    const m = applyOk(emptyModel(), addLevel(level(L1))).model;
    expect(errorCode(m, addLevel(level(L1)))).toBe("level-exists");
    expect(errorCode(m, removeLevel(L2 as LevelId))).toBe("level-not-found");
    expect(errorCode(m, updateLevel(L2 as LevelId, { name: "x" }))).toBe("level-not-found");
    expect(errorCode(m, updateLevel(L1 as LevelId, { name: "" }))).toBe("invalid-input");
    expect(errorCode(emptyModel(), addLevel(level("not-a-uuid")))).toBe("invalid-input");
    const withBox = applyOk(m, addElement(box(E1, L1))).model;
    expect(errorCode(withBox, removeLevel(L1 as LevelId))).toBe("level-in-use");
  });
});

describe("element commands", () => {
  const base = (): Model => applyOk(emptyModel(), addLevel(level(L1))).model;

  it("adds an element with props validated and defaulted by its definition", () => {
    const el = { ...box(E1, L1), props: { width: 900, depth: 450 } };
    const a = applyOk(base(), addElement(el));
    expect(a.model.elements.get(E1 as ElementId)?.props).toEqual({
      width: 900,
      depth: 450,
      label: "",
    });
    expect(a.changes.elements.added).toEqual([E1]);
  });

  it("rejects unknown kinds, invalid props, missing level, duplicates and bad input", () => {
    const m = base();
    expect(errorCode(m, addElement({ ...box(E1, L1), kind: "nope" }))).toBe("unknown-kind");
    expect(errorCode(m, addElement({ ...box(E1, L1), props: { width: -1, depth: 1 } }))).toBe(
      "invalid-props",
    );
    expect(errorCode(m, addElement(box(E1, L2)))).toBe("level-not-found");
    expect(errorCode(m, addElement({ ...box(E1, L1), kind: "" }))).toBe("invalid-input");
    const withBox = applyOk(m, addElement(box(E1, L1))).model;
    expect(errorCode(withBox, addElement(box(E1, L1)))).toBe("element-exists");
  });

  it("sets props and removes elements", () => {
    const m = applyOk(base(), addElement(box(E1, L1))).model;
    const s = applyOk(m, setElementProps(E1 as ElementId, { width: 2000, depth: 600, label: "A" }));
    expect(s.model.elements.get(E1 as ElementId)?.props).toMatchObject({ width: 2000, label: "A" });
    expect(errorCode(m, setElementProps(E1 as ElementId, { width: "x" }))).toBe("invalid-props");
    expect(errorCode(m, setElementProps(uid(99) as ElementId, {}))).toBe("element-not-found");
    const r = applyOk(m, removeElement(E1 as ElementId));
    expect(r.model.elements.size).toBe(0);
    expect(errorCode(r.model, removeElement(E1 as ElementId))).toBe("element-not-found");
  });

  it("never mutates the input model", () => {
    const m = base();
    const before = toPlain(m);
    applyOk(m, addElement(box(E1, L1)));
    expect(toPlain(m)).toEqual(before);
  });
});

describe("transaction", () => {
  it("groups commands into one change set and one inverse", () => {
    const t = transaction("draw", [addLevel(level(L1)), addElement(box(E1, L1))]);
    const a = applyOk(emptyModel(), t);
    expect(a.changes.levels.added).toEqual([L1]);
    expect(a.changes.elements.added).toEqual([E1]);
    const undone = applyOk(a.model, a.inverse);
    expect(undone.model.levels.size).toBe(0);
    expect(undone.model.elements.size).toBe(0);
  });

  it("applies nothing when one command fails, and rejects empty transactions", () => {
    const m = emptyModel();
    const t = transaction("bad", [addLevel(level(L1)), addElement(box(E1, L2))]);
    expect(errorCode(m, t)).toBe("level-not-found");
    expect(m.levels.size).toBe(0);
    expect(errorCode(m, transaction("empty", []))).toBe("empty-transaction");
  });
});
