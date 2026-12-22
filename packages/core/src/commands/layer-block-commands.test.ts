import { describe, expect, it } from "vitest";
import { createDocument } from "../document.ts";
import { addDetailLine } from "../elements/detail-line.ts";
import { blockMatrix, BLOCK_INSERT, type BlockInsertProps } from "../elements/block-insert.ts";
import { PLAN_ELEMENT_DEFINITIONS } from "../elements/plan-elements.ts";
import type { BlockId, ElementId, GroupId, LayerId, LevelId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { emptyModel, level, uid } from "../testing/support.ts";
import { applyAffine, reflection, rotation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { createBlock, explodeInserts, removeBlock } from "./block-commands.ts";
import {
  groupElements,
  onLayer,
  putLayer,
  removeLayer,
  setElementsLayer,
  ungroupElements,
  withGroupMates,
} from "./layer-commands.ts";
import { addLevel } from "./level-commands.ts";
import { transformElements } from "./transform-commands.ts";

const levelId = uid(1) as LevelId;
const a = uid(2) as ElementId;
const b = uid(3) as ElementId;
const layer = { id: uid(10) as LayerId, name: "Mobiliário", visible: true, locked: false };

const setup = () => {
  const created = createDefinitionRegistry(PLAN_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  const doc = createDocument(emptyModel(), { registry: created.value });
  doc.execute(addLevel(level(levelId)));
  doc.execute(addDetailLine(levelId, vec2(100, 0), vec2(200, 0), a));
  doc.execute(addDetailLine(levelId, vec2(100, 50), vec2(200, 50), b));
  return doc;
};

describe("layers", () => {
  it("adds, edits, assigns and removes layers through undo", () => {
    const doc = setup();
    expect(doc.execute(putLayer(layer)).ok).toBe(true);
    expect(doc.execute(putLayer({ ...layer, visible: false })).ok).toBe(true);
    expect(doc.model().layers.get(layer.id)?.visible).toBe(false);
    doc.undo();
    expect(doc.model().layers.get(layer.id)?.visible).toBe(true);
    expect(doc.execute(setElementsLayer([a], layer.id)).ok).toBe(true);
    expect(doc.model().elements.get(a)?.layerId).toBe(layer.id);
    expect(doc.execute(removeLayer(layer.id))).toMatchObject({ ok: false });
    doc.execute(setElementsLayer([a], undefined));
    expect("layerId" in (doc.model().elements.get(a) ?? {})).toBe(false);
    expect(doc.execute(removeLayer(layer.id)).ok).toBe(true);
    expect(doc.execute(setElementsLayer([a], layer.id))).toMatchObject({
      ok: false,
      error: { code: "layer-not-found" },
    });
    expect(doc.execute(putLayer({ ...layer, name: "" })).ok).toBe(false);
  });
});

describe("groups", () => {
  it("groups, finds group mates and ungroups", () => {
    const doc = setup();
    const group = uid(20) as GroupId;
    doc.execute(groupElements([a, b], group));
    expect(withGroupMates(doc.model(), [a])).toEqual(new Set([a, b]));
    doc.execute(ungroupElements([a, b]));
    expect(withGroupMates(doc.model(), [a])).toEqual(new Set([a]));
    doc.undo();
    expect(doc.model().elements.get(b)?.groupId).toBe(group);
  });
});

describe("blocks", () => {
  it("turns a selection into a block and one insert, in one undo step", () => {
    const doc = setup();
    const blockId = uid(30) as BlockId;
    const insertId = uid(31) as ElementId;
    const request = { name: "Sofá", ids: [a, b], base: vec2(100, 0), levelId };
    expect(doc.execute(createBlock(request, blockId, insertId)).ok).toBe(true);
    expect(doc.model().elements.size).toBe(1);
    expect(doc.model().elements.get(insertId)?.kind).toBe(BLOCK_INSERT);
    expect(doc.model().blocks.get(blockId)?.parts[0]?.props).toEqual({
      start: vec2(0, 0),
      end: vec2(100, 0),
    });
    expect(doc.execute(removeBlock(blockId))).toMatchObject({ error: { code: "block-in-use" } });
    expect(doc.execute(explodeInserts([insertId])).ok).toBe(true);
    const lines = [...doc.model().elements.values()].map((e) => e.props["start"]);
    expect(lines).toEqual(expect.arrayContaining([vec2(100, 0), vec2(100, 50)]));
    doc.undo();
    doc.undo();
    expect(doc.model().elements.size).toBe(2);
    expect(doc.model().blocks.size).toBe(0);
    expect(doc.execute(explodeInserts([a]))).toMatchObject({ ok: false });
  });

  it("composes an insert with rotations and mirrors", () => {
    const doc = setup();
    const insertId = uid(31) as ElementId;
    doc.execute(
      createBlock(
        { name: "B", ids: [a], base: vec2(100, 0), levelId },
        uid(30) as BlockId,
        insertId,
      ),
    );
    doc.execute(transformElements([insertId], rotation(vec2(0, 0), Math.PI / 2)));
    doc.execute(transformElements([insertId], reflection(vec2(0, 0), vec2(1, 0))));
    const props = doc.model().elements.get(insertId)?.props as unknown as BlockInsertProps;
    expect(props.mirrored).toBe(true);
    // The block's (100, 0) point went to (0, 100) by the rotation, then to (0, -100).
    const end = applyAffine(blockMatrix(props), vec2(100, 0));
    expect(end.x).toBeCloseTo(0);
    expect(end.y).toBeCloseTo(-200);
  });
});

describe("current layer", () => {
  it("puts new elements on the current layer, undone together", () => {
    const doc = setup();
    doc.execute(putLayer(layer));
    const c = uid(40) as ElementId;
    expect(
      doc.execute(onLayer(addDetailLine(levelId, vec2(0, 0), vec2(1, 1), c), layer.id)).ok,
    ).toBe(true);
    expect(doc.model().elements.get(c)?.layerId).toBe(layer.id);
    doc.undo();
    expect(doc.model().elements.has(c)).toBe(false);
    doc.redo();
    expect(doc.model().elements.get(c)?.layerId).toBe(layer.id);
  });
});
