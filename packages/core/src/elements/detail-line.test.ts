import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addLevel } from "../commands/level-commands.ts";
import { addElement, moveElement } from "../commands/element-commands.ts";
import { createDocument } from "../document.ts";
import type { ElementId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { box, emptyModel, level, testBoxDefinition, uid } from "../testing/support.ts";
import { vec2 } from "../vector.ts";
import { addDetailLine, COORDINATE_LIMIT_MM, detailLineDefinition } from "./detail-line.ts";

const registry = () => {
  const created = createDefinitionRegistry([detailLineDefinition, testBoxDefinition]);
  if (!created.ok) throw new Error("registry");
  return created.value;
};

const setup = () => {
  const doc = createDocument(emptyModel(), { registry: registry() });
  const levelId = uid(1);
  doc.execute(addLevel(level(levelId)));
  return { doc, levelId: level(levelId).id };
};

describe("detail line", () => {
  it("adds a line, moves it and undoes both", () => {
    const { doc, levelId } = setup();
    const id = uid(2) as ElementId;
    expect(doc.execute(addDetailLine(levelId, vec2(0, 0), vec2(1000, 0), id)).ok).toBe(true);
    expect(doc.execute(moveElement(id, vec2(10, 20))).ok).toBe(true);
    expect(doc.model().elements.get(id)?.props).toEqual({
      start: { x: 10, y: 20 },
      end: { x: 1010, y: 20 },
    });
    doc.undo();
    expect(doc.model().elements.get(id)?.props).toEqual({
      start: { x: 0, y: 0 },
      end: { x: 1000, y: 0 },
    });
    doc.undo();
    expect(doc.model().elements.size).toBe(0);
  });

  it.each([
    ["zero length", vec2(5, 5), vec2(5, 5)],
    ["outside the drawing limit", vec2(0, 0), vec2(COORDINATE_LIMIT_MM + 1, 0)],
    ["not a number", vec2(Number.NaN, 0), vec2(1, 0)],
  ])("refuses a %s line", (_name, start, end) => {
    const { doc, levelId } = setup();
    const result = doc.execute(addDetailLine(levelId, start, end));
    expect(result).toMatchObject({ ok: false, error: { code: "invalid-props" } });
  });

  it("refuses to move unknown elements and kinds without translate", () => {
    const { doc, levelId } = setup();
    expect(doc.execute(moveElement(uid(9) as ElementId, vec2(1, 1)))).toMatchObject({
      ok: false,
      error: { code: "element-not-found" },
    });
    doc.execute(addElement(box(uid(3), levelId)));
    expect(doc.execute(moveElement(uid(3) as ElementId, vec2(1, 1)))).toMatchObject({
      ok: false,
      error: { code: "not-movable", kind: "test.box" },
    });
  });

  it("moving by d then by -d restores the line (property)", async () => {
    const coordinate = fc.integer({ min: -1_000_000, max: 1_000_000 });
    await fc.assert(
      fc.property(coordinate, coordinate, coordinate, coordinate, (x, y, dx, dy) => {
        const { doc, levelId } = setup();
        const id = uid(4) as ElementId;
        doc.execute(addDetailLine(levelId, vec2(x, y), vec2(x + 500, y), id));
        const before = doc.model().elements.get(id)?.props;
        doc.execute(moveElement(id, vec2(dx, dy)));
        doc.execute(moveElement(id, vec2(-dx, -dy)));
        expect(doc.model().elements.get(id)?.props).toEqual(before);
      }),
      { numRuns: 200 },
    );
  });
});
