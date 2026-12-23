import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { AssetId, ElementId, LevelId, Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { createProject, openProject, saveCleanCopy } from "./project-store.ts";
import { sampleModel, tempDir, uid } from "./testing/fixtures.ts";

const withAssets = (): Model => {
  const model = sampleModel(2);
  const used = uid(50) as AssetId;
  const unused = uid(51) as AssetId;
  const image = {
    id: uid(60) as ElementId,
    kind: "test.image",
    levelId: uid(1) as LevelId,
    props: { assetId: used },
  };
  return {
    ...model,
    elements: new Map([...model.elements, [image.id, image]]),
    assets: new Map([
      [used, { id: used, mime: "image/png", data: "iVBORw0KGgo=" }],
      [unused, { id: unused, mime: "image/png", data: "iVBORw0KGgo=" }],
    ]),
  };
};

describe("clean copy (SEC-05)", () => {
  it("writes the model alone: no versions, no unused asset, no working copy left", () => {
    const dir = tempDir();
    const work = join(dir, "work");
    const model = withAssets();
    const original = createProject(work, model);
    if (!original.ok) throw new Error("create");
    original.value.createVersion(
      { id: "v1", name: "Entrega", createdAt: "2026-12-22T10:00:00Z" },
      model,
    );
    const before = readdirSync(work).length;
    const target = join(dir, "limpa.grafita");
    expect(saveCleanCopy(work, model, target)).toEqual({ ok: true, value: target });
    expect(readdirSync(work)).toHaveLength(before);
    original.value.close();
    const copy = openProject(target, work);
    if (!copy.ok) throw new Error("open");
    expect(copy.value.listVersions()).toEqual([]);
    const loaded = copy.value.load();
    expect(loaded.ok && [...loaded.value.assets.keys()]).toEqual([uid(50)]);
    expect(loaded.ok && loaded.value.elements.size).toBe(3);
    copy.value.close();
  });
});
