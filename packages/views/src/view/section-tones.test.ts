import { vec2, type View } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { house, planView, registries } from "../testing/view-testing.ts";
import { boundsOf } from "../sheet/paper.ts";
import { sectionDrawing } from "./section-view.ts";
import { toneViewOf } from "./section-tones.ts";

const section = (patch: Partial<View> = {}): View =>
  planView({
    kind: "section",
    line: { a: vec2(-500, 2000), b: vec2(5500, 2000) },
    depth: 8000,
    ...patch,
  });

describe("the tones under a Brutalista section (M10.23)", () => {
  it("asks the 3D engine for a picture of exactly the drawing, only in that style", () => {
    const model = house();
    const view = section({ style: "brutalist", perspective: {} });
    const { tones, vanish, primitives } = sectionDrawing(model, view, registries.solids);
    expect(tones?.rect).toEqual(boundsOf(primitives));
    expect(tones?.perspective?.vanish).toEqual(vanish);
    expect(tones?.depth).toBe(Infinity);
    const plain = sectionDrawing(model, section({ style: "soft" }), registries.solids);
    expect(plain.tones).toBeUndefined();
    expect(plain.vanish).toBeUndefined();
  });

  it("leaves the cut earth out, and has nothing to paint without a drawing", () => {
    const eye = {
      solids: [],
      line: { a: vec2(0, 0), b: vec2(1, 0) },
      perspective: undefined,
      depth: 1000,
    };
    expect(toneViewOf({ ...eye, primitives: [], terrain: [] })).toBeUndefined();
    const primitives = [
      { kind: "line", source: "x" as never, a: vec2(0, 0), b: vec2(100, 50), style: "outline" },
    ] as const;
    const tones = toneViewOf({ ...eye, primitives, terrain: [[vec2(0, 10), vec2(100, 20)]] });
    expect(tones?.earth).toEqual([[vec2(0, 10), vec2(100, 20), vec2(100, -50), vec2(0, -50)]]);
  });
});
