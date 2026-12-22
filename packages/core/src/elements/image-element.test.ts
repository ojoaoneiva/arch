import { describe, expect, it } from "vitest";
import { putAsset } from "../commands/asset-commands.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { emptyModel, testContext, uid } from "../testing/support.ts";
import { reflection, rotation, scaling } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import type { AssetId } from "../ids.ts";
import { imageCorners, imageDefinition, type ImageProps } from "./image-element.ts";

const props: ImageProps = {
  assetId: uid(5) as AssetId,
  position: vec2(100, 0),
  width: 200,
  height: 100,
  rotation: 0,
  mirrored: false,
};

const registry = createDefinitionRegistry([imageDefinition]);

const transformed = (m: Parameters<typeof imageDefinition.transform & object>[1]): ImageProps => {
  if (!registry.ok) throw new Error("registry");
  const r = registry.value.transform("image", props as unknown as Record<string, unknown>, m);
  if (!r.ok) throw new Error(r.error.code);
  return r.value as unknown as ImageProps;
};

describe("image element", () => {
  it("covers width × height from its position", () => {
    const [a, b, c, d] = imageCorners(props);
    expect([a, b, c, d]).toEqual([vec2(100, 0), vec2(300, 0), vec2(300, 100), vec2(100, 100)]);
  });

  it("scales, turns and mirrors with a transform", () => {
    const scaled = transformed(scaling(vec2(100, 0), 10));
    expect(scaled).toMatchObject({ width: 2000, height: 1000, position: { x: 100, y: 0 } });
    const turned = transformed(rotation(vec2(0, 0), Math.PI / 2));
    expect(turned.rotation).toBeCloseTo(Math.PI / 2);
    expect(turned.position.y).toBeCloseTo(100);
    const mirrored = transformed(reflection(vec2(0, 0), vec2(0, 1)));
    expect(mirrored.mirrored).toBe(true);
    expect(imageCorners(mirrored)[1].x).toBeCloseTo(-300);
  });

  it("keeps assets through a command and its inverse", () => {
    const asset = { id: uid(5) as AssetId, mime: "image/png" as const, data: "iVBORw0KGgo=" };
    const put = putAsset(asset).apply(emptyModel(), testContext());
    if (!put.ok) throw new Error(put.error.code);
    expect(put.value.model.assets.get(asset.id)).toEqual(asset);
    const undone = put.value.inverse.apply(put.value.model, testContext());
    expect(undone.ok && undone.value.model.assets.size).toBe(0);
    if (!undone.ok) return;
    const again = undone.value.inverse.apply(undone.value.model, testContext());
    expect(again.ok && again.value.model.assets.size).toBe(1);
    const missing = put.value.inverse.apply(emptyModel(), testContext());
    expect(!missing.ok && missing.error.code).toBe("asset-not-found");
    const replaced = putAsset({ ...asset, mime: "image/jpeg" }).apply(
      put.value.model,
      testContext(),
    );
    expect(replaced.ok && replaced.value.model.assets.get(asset.id)?.mime).toBe("image/jpeg");
    const bad = putAsset({ ...asset, data: "<>" }).apply(emptyModel(), testContext());
    expect(!bad.ok && bad.error.code).toBe("invalid-input");
  });
});
