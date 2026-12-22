import { describe, expect, it } from "vitest";
import { createDocument } from "../document.ts";
import type { ElementId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { emptyModel, level, testBoxDefinition, uid } from "../testing/support.ts";
import { rotation, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { addDetailLine } from "../elements/detail-line.ts";
import { PLAN_ELEMENT_DEFINITIONS } from "../elements/plan-elements.ts";
import { addLevel } from "./level-commands.ts";
import { copyElements, transformElements } from "./transform-commands.ts";

const setup = () => {
  const created = createDefinitionRegistry([...PLAN_ELEMENT_DEFINITIONS, testBoxDefinition]);
  if (!created.ok) throw new Error("registry");
  const context = { registry: created.value };
  const doc = createDocument(emptyModel(), context);
  doc.execute(addLevel(level(uid(1))));
  const ids = [uid(2), uid(3)] as ElementId[];
  doc.execute(addDetailLine(level(uid(1)).id, vec2(0, 0), vec2(100, 0), ids[0]));
  doc.execute(addDetailLine(level(uid(1)).id, vec2(0, 50), vec2(100, 50), ids[1]));
  return { doc, context, ids };
};

describe("transform and copy commands", () => {
  it("rotates a selection in one undo step", () => {
    const { doc, ids } = setup();
    expect(doc.execute(transformElements(ids, rotation(vec2(0, 0), Math.PI))).ok).toBe(true);
    const end = (doc.model().elements.get(ids[0] as ElementId)?.props as { end: { x: number } })
      .end;
    expect(end.x).toBeCloseTo(-100);
    doc.undo();
    expect(doc.model().elements.get(ids[0] as ElementId)?.props).toEqual({
      start: vec2(0, 0),
      end: vec2(100, 0),
    });
  });

  it("copies a selection once per transform (linear array)", () => {
    const { doc, ids } = setup();
    const steps = [1, 2, 3].map((n) => translation(vec2(0, 200 * n)));
    const copied = copyElements(ids, steps);
    expect(copied.copies).toHaveLength(6);
    expect(doc.execute(copied.command).ok).toBe(true);
    expect(doc.model().elements.size).toBe(8);
    doc.undo();
    expect(doc.model().elements.size).toBe(2);
    doc.redo();
    expect(doc.model().elements.has(copied.copies[5] as ElementId)).toBe(true);
  });

  it("refuses unknown elements", () => {
    const { doc } = setup();
    const result = doc.execute(transformElements([uid(9) as ElementId], translation(vec2(1, 1))));
    expect(result.ok).toBe(false);
  });
});
