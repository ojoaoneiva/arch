// Property (doc 09 §5): for any valid command sequence, applying every inverse in reverse
// order restores the original model exactly.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { ElementId, LevelId } from "../ids.ts";
import type { Model } from "../model/model.ts";
import { box, emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { mm } from "../units.ts";
import type { Command } from "./command.ts";
import { addElement, removeElement, setElementProps } from "./element-commands.ts";
import { addLevel, removeLevel, updateLevel } from "./level-commands.ts";
import { transaction } from "./transaction.ts";

const ctx = testContext();
const idx = fc.integer({ min: 1, max: 6 });
const size = fc.double({ min: 1, max: 50_000, noNaN: true });

const commandArb: fc.Arbitrary<Command> = fc.oneof(
  fc
    .tuple(idx, fc.double({ min: -50_000, max: 50_000, noNaN: true }))
    .map(([i, z]) => addLevel(level(uid(i), z))),
  idx.map((i) => removeLevel(uid(i) as LevelId)),
  fc
    .tuple(idx, fc.string({ minLength: 1, maxLength: 20 }))
    .map(([i, name]) => updateLevel(uid(i) as LevelId, { name, elevation: mm(i * 100) })),
  fc.tuple(idx, idx, size, size).map(([e, l, w, d]) => addElement(box(uid(100 + e), uid(l), w, d))),
  idx.map((e) => removeElement(uid(100 + e) as ElementId)),
  fc
    .tuple(idx, size, size)
    .map(([e, w, d]) =>
      setElementProps(uid(100 + e) as ElementId, { width: w, depth: d, label: "p" }),
    ),
);

const seeded = (): Model => {
  let m = emptyModel();
  for (const c of [
    addLevel(level(uid(1))),
    addLevel(level(uid(2), 3000)),
    addElement(box(uid(101), uid(1))),
  ]) {
    const r = c.apply(m, ctx);
    if (!r.ok) throw new Error("seed");
    m = r.value.model;
  }
  return m;
};

describe("apply + invert = identity", () => {
  it("holds for random command sequences (failed commands are skipped)", async () => {
    await fc.assert(
      fc.property(fc.array(commandArb, { maxLength: 30 }), (commands) => {
        const start = seeded();
        let model = start;
        const inverses: Command[] = [];
        for (const command of commands) {
          const r = command.apply(model, ctx);
          if (!r.ok) continue;
          model = r.value.model;
          inverses.unshift(r.value.inverse);
        }
        for (const inverse of inverses) {
          const r = inverse.apply(model, ctx);
          expect(r.ok).toBe(true);
          if (r.ok) model = r.value.model;
        }
        expect(toPlain(model)).toEqual(toPlain(start));
      }),
      { numRuns: 300 },
    );
  });

  it("holds for transactions built from random commands", async () => {
    await fc.assert(
      fc.property(fc.array(commandArb, { minLength: 1, maxLength: 10 }), (commands) => {
        const start = seeded();
        const r = transaction("random", commands).apply(start, ctx);
        if (!r.ok) return;
        const back = r.value.inverse.apply(r.value.model, ctx);
        expect(back.ok).toBe(true);
        if (back.ok) expect(toPlain(back.value.model)).toEqual(toPlain(start));
      }),
      { numRuns: 300 },
    );
  });
});
