import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createDocument } from "../document.ts";
import type { ElementId } from "../ids.ts";
import { box, emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { addElements, removeElements } from "./bulk-element-commands.ts";
import { addLevel } from "./level-commands.ts";

const setup = () => {
  const doc = createDocument(emptyModel(), testContext());
  doc.execute(addLevel(level(uid(1))));
  return doc;
};

describe("bulk element commands", () => {
  it("adds many elements in one step and undoes them together", () => {
    const doc = setup();
    const before = toPlain(doc.model());
    const result = doc.execute(addElements([box(uid(2), uid(1)), box(uid(3), uid(1))]));
    expect(result).toMatchObject({ ok: true, value: { elements: { added: [uid(2), uid(3)] } } });
    expect(doc.model().elements.size).toBe(2);
    doc.undo();
    expect(toPlain(doc.model())).toEqual(before);
    doc.redo();
    expect(doc.model().elements.size).toBe(2);
  });

  it("rejects the whole batch when one element is invalid or repeated", () => {
    const doc = setup();
    expect(doc.execute(addElements([box(uid(2), uid(1)), box(uid(2), uid(1))]))).toMatchObject({
      ok: false,
      error: { code: "element-exists" },
    });
    expect(doc.execute(addElements([box(uid(3), uid(1)), box(uid(4), uid(9))]))).toMatchObject({
      ok: false,
      error: { code: "level-not-found" },
    });
    expect(doc.model().elements.size).toBe(0);
  });

  it("removes many elements and refuses unknown ids", () => {
    const doc = setup();
    doc.execute(addElements([box(uid(2), uid(1)), box(uid(3), uid(1))]));
    expect(doc.execute(removeElements([uid(2) as ElementId, uid(9) as ElementId]))).toMatchObject({
      ok: false,
      error: { code: "element-not-found" },
    });
    expect(doc.execute(removeElements([uid(2) as ElementId])).ok).toBe(true);
    expect([...doc.model().elements.keys()]).toEqual([uid(3)]);
    doc.undo();
    expect(doc.model().elements.size).toBe(2);
  });

  it("add-many followed by undo is the identity (property)", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 60 }), (count) => {
        const doc = setup();
        const before = toPlain(doc.model());
        const boxes = Array.from({ length: count }, (_, i) => box(uid(100 + i), uid(1)));
        doc.execute(addElements(boxes));
        doc.undo();
        expect(toPlain(doc.model())).toEqual(before);
      }),
      { numRuns: 50 },
    );
  });
});
