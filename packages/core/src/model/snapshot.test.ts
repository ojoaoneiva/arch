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
    const future = fromSnapshot({ ...toSnapshot(emptyModel()), version: 2 });
    expect(!future.ok && future.error.code).toBe("invalid-snapshot");
    const dangling = fromSnapshot({ ...toSnapshot(emptyModel()), elements: [box(uid(2), uid(9))] });
    expect(!dangling.ok && dangling.error.code).toBe("dangling-level");
  });
});
