import type { CatalogModel } from "@grafita/content";
import type { ElementId } from "@grafita/core";
import type { LibraryPlacement } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { BLOSSOM_SIZE, blossomPixels } from "../realistic/blossom-pixels.ts";
import {
  biasOf,
  groupPlacements,
  heightOf,
  instanceOf,
  lodOf,
  lodsFrom,
  nearestFirst,
  seeded,
} from "./model-instances.ts";

const at = (x: number, more: Partial<LibraryPlacement> = {}): LibraryPlacement => ({
  source: "e" as ElementId,
  model: "coconut-palm",
  variant: 0,
  base: { x, y: 2000, z: 500 },
  rotation: 0,
  mirrored: false,
  scale: 1,
  seed: 1,
  ...more,
});
const vary: NonNullable<CatalogModel["vary"]> = { scale: [0.8, 1.2], hue: 0.05 };
const entry = { variants: [{ size: [1000, 1000, 9000] }, { size: [1000, 1000, 12_000] }] };

describe("library model instances (M8)", () => {
  it("draws the same numbers from the same seed and others from another", () => {
    expect(seeded(7)).toEqual(seeded(7));
    expect(seeded(7)).not.toEqual(seeded(8));
    for (const r of seeded(123)) expect(r >= 0 && r < 1).toBe(true);
  });

  it("stands an object as placed when its model does not vary", () => {
    const t = instanceOf(at(1000, { rotation: 0.5, scale: 2 }), undefined);
    expect(t.position).toEqual([1, 0.5, -2]);
    expect(t.turn).toBe(0.5);
    expect(t.scale).toEqual([2, 2, 2]);
    expect(t.tint).toEqual([1, 1, 1]);
  });

  it("varies a plant's size, turn and hue within the catalog's range", () => {
    const plants = Array.from({ length: 30 }, (_, seed) => instanceOf(at(0, { seed }), vary));
    for (const t of plants) {
      expect(t.scale[0]).toBeGreaterThanOrEqual(0.8);
      expect(t.scale[0]).toBeLessThanOrEqual(1.2);
      for (const c of t.tint) expect(Math.abs(c - 1)).toBeLessThan(0.15);
    }
    expect(new Set(plants.map((t) => t.scale[0].toFixed(3))).size).toBeGreaterThan(20);
    expect(new Set(plants.map((t) => t.turn.toFixed(3))).size).toBe(30);
  });

  it("flips a mirrored copy along the scene's z", () => {
    expect(instanceOf(at(0, { mirrored: true }), undefined).scale).toEqual([1, 1, -1]);
  });

  it("steps a copy down as it shrinks in the view, sooner with a lower bias", () => {
    expect(lodOf(10, 50)).toBe(0);
    expect(lodOf(10, 200)).toBe(1);
    expect(lodOf(10, 1000)).toBe(2);
    expect(lodOf(10, 120, 1)).toBe(1);
    expect(lodOf(10, 120, 1.5)).toBe(0);
    expect(lodOf(1, 0)).toBe(0);
    const copies = [
      { position: [0, 0, -5] as const, height: 2 },
      { position: [0, 0, -500] as const, height: 2 },
    ];
    expect(lodsFrom([0, 1.6, 0], copies)).toEqual([0, 2]);
  });

  it("steps an authored plant down sooner in the live view, never in a render", () => {
    expect(biasOf(1, true)).toBe(0.4);
    expect(biasOf(0.25, true)).toBe(0.25);
    expect(biasOf(1.5, true)).toBe(1.5);
    expect(biasOf(1, false)).toBe(1);
    expect(lodOf(10, 50, biasOf(1, true))).toBe(1);
  });

  it("measures a placement's height from its variant, or from an import's own", () => {
    const model = entry as unknown as CatalogModel;
    expect(heightOf(at(0, { variant: 1, scale: 0.5 }), model)).toBeCloseTo(6);
    expect(heightOf(at(0, { variant: 9 }), model)).toBeCloseTo(12);
    expect(heightOf(at(0), undefined, 800)).toBeCloseTo(0.8);
  });

  it("groups copies by model, variant and mirror, and loads the nearest first", () => {
    const groups = groupPlacements(
      [
        at(90_000),
        at(1000, { variant: 5 }),
        at(2000, { mirrored: true }),
        at(3000, { model: "sofa-modern" }),
      ],
      (model) => (model === "coconut-palm" ? 3 : 1),
    );
    expect(groups.map((g) => g.key)).toEqual([
      "coconut-palm#0",
      "coconut-palm#2",
      "coconut-palm#0m",
      "sofa-modern#0",
    ]);
    const order = nearestFirst(groups, [0, 1.6, -2]).map((g) => g.key);
    expect(order).toEqual(["coconut-palm#2", "coconut-palm#0m", "sofa-modern#0", "coconut-palm#0"]);
  });
});

describe("ipê blossoms (M8)", () => {
  it("draws flowers of the colour on a transparent square", () => {
    const pixels = blossomPixels([1, 0.8, 0.2]);
    expect(pixels).toHaveLength(BLOSSOM_SIZE * BLOSSOM_SIZE * 4);
    let opaque = 0;
    let warm = true;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 0) continue;
      opaque += 1;
      warm &&= (pixels[i] ?? 0) >= (pixels[i + 2] ?? 0);
    }
    expect(opaque / (BLOSSOM_SIZE * BLOSSOM_SIZE)).toBeGreaterThan(0.2);
    expect(opaque / (BLOSSOM_SIZE * BLOSSOM_SIZE)).toBeLessThan(0.9);
    expect(warm).toBe(true);
  });
});
