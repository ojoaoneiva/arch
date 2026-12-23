import { describe, expect, it } from "vitest";
import { box, emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { addElement } from "../commands/element-commands.ts";
import { addLevel } from "../commands/level-commands.ts";
import { transaction } from "../commands/transaction.ts";
import { fromSnapshot, toSnapshot } from "./snapshot.ts";

describe("model snapshot", () => {
  it("round-trips a model", () => {
    const r = transaction("seed", [addLevel(level(uid(1))), addElement(box(uid(2), uid(1)))]).apply(
      emptyModel(),
      testContext(),
    );
    if (!r.ok) throw new Error("seed");
    const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(r.value.model))));
    expect(back.ok && toPlain(back.value)).toEqual(toPlain(r.value.model));
  });

  it("rejects hostile or inconsistent input", () => {
    const bad = fromSnapshot({
      version: 1,
      project: { id: "x", name: "" },
      levels: [],
      elements: [],
    });
    expect(!bad.ok && bad.error.code).toBe("invalid-snapshot");
    expect(!fromSnapshot(null).ok).toBe(true);
    const future = fromSnapshot({ ...toSnapshot(emptyModel()), version: 6 });
    expect(!future.ok && future.error.code).toBe("invalid-snapshot");
    const dangling = fromSnapshot({ ...toSnapshot(emptyModel()), elements: [box(uid(2), uid(9))] });
    expect(!dangling.ok && dangling.error.code).toBe("dangling-level");
    const model = toSnapshot(emptyModel());
    const onLayer = { ...box(uid(2), uid(1)), layerId: uid(7) };
    const noLayer = fromSnapshot({ ...model, levels: [level(uid(1))], elements: [onLayer] });
    expect(!noLayer.ok && noLayer.error.code).toBe("dangling-layer");
  });

  it("migrates a v1 snapshot (no layers, no blocks) forward", () => {
    const v1 = { version: 1, project: toSnapshot(emptyModel()).project, levels: [], elements: [] };
    const migrated = fromSnapshot(v1);
    expect(migrated.ok && migrated.value.layers.size).toBe(0);
    expect(migrated.ok && migrated.value.blocks.size).toBe(0);
    expect(migrated.ok && migrated.value.assets.size).toBe(0);
  });

  it("keeps base-image assets and refuses data that is not base64", () => {
    const asset = { id: uid(5), mime: "image/png" as const, data: "iVBORw0KGgo=" };
    const snapshot = { ...toSnapshot(emptyModel()), assets: [asset] };
    const back = fromSnapshot(JSON.parse(JSON.stringify(snapshot)));
    expect(back.ok && [...back.value.assets.values()]).toEqual([asset]);
    const bad = fromSnapshot({ ...snapshot, assets: [{ ...asset, data: "<script>" }] });
    expect(!bad.ok && bad.error.code).toBe("invalid-snapshot");
  });
});
