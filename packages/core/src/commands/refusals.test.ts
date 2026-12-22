/** The refusals of the M1 commands: every guard answers with its error and leaves the model. */
import { describe, expect, it } from "vitest";
import { createDocument } from "../document.ts";
import { addDetailLine } from "../elements/detail-line.ts";
import { PLAN_ELEMENT_DEFINITIONS } from "../elements/plan-elements.ts";
import type { BlockId, ElementId, LayerId, LevelId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { emptyModel, level, uid } from "../testing/support.ts";
import { IDENTITY, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { createBlock, explodeInserts, putBlock, removeBlock } from "./block-commands.ts";
import type { Command } from "./command.ts";
import { onLayer, putLayer, removeLayer, setElementsLayer } from "./layer-commands.ts";
import { addLevel } from "./level-commands.ts";
import { copyElements, transformElements } from "./transform-commands.ts";

const levelId = uid(1) as LevelId;
const line = uid(2) as ElementId;
const missing = uid(99) as ElementId;
const layerId = uid(10) as LayerId;
const blockId = uid(20) as BlockId;

const setup = () => {
  const created = createDefinitionRegistry(PLAN_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  const doc = createDocument(emptyModel(), { registry: created.value });
  doc.execute(addLevel(level(levelId)));
  doc.execute(addDetailLine(levelId, vec2(0, 0), vec2(100, 0), line));
  return doc;
};

const codeOf = (doc: ReturnType<typeof setup>, command: Command): string | undefined => {
  const result = doc.execute(command);
  return result.ok ? undefined : result.error.code;
};

describe("command refusals", () => {
  it("refuses bad layers and layer moves", () => {
    const doc = setup();
    expect(codeOf(doc, putLayer({ id: layerId, name: "", visible: true, locked: false }))).toBe(
      "invalid-input",
    );
    expect(codeOf(doc, removeLayer(layerId))).toBe("layer-not-found");
    expect(codeOf(doc, setElementsLayer([line], layerId))).toBe("layer-not-found");
    doc.execute(putLayer({ id: layerId, name: "A", visible: true, locked: false }));
    expect(
      codeOf(doc, putLayer({ id: layerId, name: "B", visible: false, locked: false })),
    ).toBeUndefined();
    expect(doc.model().layers.get(layerId)?.name).toBe("B");
    doc.undo();
    expect(doc.model().layers.get(layerId)?.name).toBe("A");
    expect(codeOf(doc, setElementsLayer([missing], layerId))).toBe("element-not-found");
    doc.execute(setElementsLayer([line], layerId));
    expect(codeOf(doc, removeLayer(layerId))).toBe("layer-in-use");
  });

  it("passes failures and empty results through onLayer", () => {
    const doc = setup();
    doc.execute(putLayer({ id: layerId, name: "A", visible: true, locked: false }));
    expect(codeOf(doc, onLayer(transformElements([missing], IDENTITY), layerId))).toBe(
      "element-not-found",
    );
    expect(
      codeOf(doc, onLayer(transformElements([line], translation(vec2(1, 0))), layerId)),
    ).toBeUndefined();
    expect(doc.model().elements.get(line)?.layerId).toBeUndefined();
  });

  it("refuses bad blocks, blocks in use and inserts that are not there", () => {
    const doc = setup();
    expect(codeOf(doc, putBlock({ id: blockId, name: "", parts: [] }))).toBe("invalid-input");
    expect(codeOf(doc, removeBlock(blockId))).toBe("block-not-found");
    expect(codeOf(doc, createBlock({ name: "B", ids: [], base: vec2(0, 0), levelId }))).toBe(
      "element-not-found",
    );
    expect(codeOf(doc, createBlock({ name: "B", ids: [missing], base: vec2(0, 0), levelId }))).toBe(
      "element-not-found",
    );
    const insert = uid(30) as ElementId;
    doc.execute(
      createBlock({ name: "B", ids: [line], base: vec2(0, 0), levelId }, blockId, insert),
    );
    expect(codeOf(doc, removeBlock(blockId))).toBe("block-in-use");
    const parts = doc.model().blocks.get(blockId)?.parts ?? [];
    expect(codeOf(doc, putBlock({ id: blockId, name: "Renamed", parts }))).toBeUndefined();
    doc.undo();
    expect(doc.model().blocks.get(blockId)?.name).toBe("B");
    expect(codeOf(doc, explodeInserts([missing]))).toBe("block-not-found");
  });

  it("refuses transforms and copies of missing elements", () => {
    const doc = setup();
    expect(codeOf(doc, transformElements([missing], IDENTITY))).toBe("element-not-found");
    expect(codeOf(doc, copyElements([missing], [IDENTITY]).command)).toBe("element-not-found");
    const { command, copies } = copyElements([line], [translation(vec2(0, 10))]);
    expect(codeOf(doc, command)).toBeUndefined();
    expect(doc.model().elements.has(copies[0] as ElementId)).toBe(true);
  });
});
