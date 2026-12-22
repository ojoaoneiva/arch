import {
  createModel,
  newProjectId,
  vec2,
  type Element,
  type ElementId,
  type LayerId,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { layerSummaries, nextNumber, selectionCorner, selectionSummary } from "./panel-model.ts";

const layer = { id: "l1" as LayerId, name: "Mob", visible: false, locked: true };
const element = (id: string, layerId?: LayerId): Element => ({
  id: id as ElementId,
  kind: "detail-line",
  levelId: "lv" as LevelId,
  props: {},
  ...(layerId === undefined ? {} : { layerId }),
});
const model = {
  ...createModel({ id: newProjectId(), name: "T" }),
  layers: new Map([[layer.id, layer]]),
  elements: new Map([
    ["a" as ElementId, element("a", layer.id)],
    ["b" as ElementId, element("b")],
  ]),
};

describe("panel model", () => {
  it("lists the default layer first and marks the current one", () => {
    const rows = layerSummaries(model, layer.id, "0");
    expect(rows.map((r) => [r.name, r.current])).toEqual([
      ["0", false],
      ["Mob", true],
    ]);
  });

  it("summarises a selection's layer, and the next free name", () => {
    expect(selectionSummary(model, new Set(["a" as ElementId])).layerId).toBe(layer.id);
    expect(selectionSummary(model, new Set(["a", "b"] as ElementId[])).layerId).toBeNull();
    expect(nextNumber(["Camada 1"], (n) => `Camada ${String(n)}`)).toBe("Camada 2");
  });

  it("finds the lower-left corner of the selection", () => {
    const source = "a" as ElementId;
    const line = { kind: "line", source, a: vec2(5, 9), b: vec2(2, 20), style: "detail" } as const;
    expect(selectionCorner([line], new Set([source]))).toEqual(vec2(2, 9));
    expect(selectionCorner([line], new Set())).toBeUndefined();
  });
});
