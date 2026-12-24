import { describe, expect, it } from "vitest";
import {
  GRID_AXIS,
  RAMP,
  type Element,
  type ElementId,
  type Model,
  type View,
} from "@grafita/core";
import { house } from "../bim/house.fixture.ts";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { drawnBox, sectionAxes, sectionTitle } from "./section-annotations.ts";
import type { ViewFormat } from "./view-format.ts";

const format = { decimal: (v: number, d: number) => v.toFixed(d) } as unknown as ViewFormat;

const axis = (id: string, label: string, x: number): Element =>
  ({
    id: id as ElementId,
    kind: GRID_AXIS,
    props: { a: { x, y: -1000 }, b: { x, y: 9000 }, label },
  }) as unknown as Element;

const section = {
  id: "00000000-0000-4000-8000-00000000aaaa",
  name: "Corte A",
  kind: "section",
  line: { a: { x: -1000, y: 2000 }, b: { x: 9000, y: 2000 } },
} as unknown as View;

const box = { left: 0, right: 8000, bottom: 0, top: 6000 };

const texts = (drawn: readonly DrawingPrimitive[]): string[] =>
  drawn.filter((p): p is TextPrimitive => p.kind === "text").map((t) => t.text);

describe("what a section adds around the building (M5C.14)", () => {
  it("letters the axes it crosses above and below, and skips parallel or distant ones", () => {
    const parallel = {
      ...axis("p", "1", 0),
      props: { a: { x: 0, y: 3000 }, b: { x: 8000, y: 3000 }, label: "1" },
    } as unknown as Element;
    const elements = [axis("a", "A", 0), axis("b", "B", 4250), axis("z", "Z", 50_000), parallel];
    const model: Model = { ...house(), elements: new Map(elements.map((e) => [e.id, e])) };
    const drawn = sectionAxes(model, section, box);
    expect(texts(drawn)).toEqual(["A", "A", "B", "B"]);
    const b = drawn.find((p): p is TextPrimitive => p.kind === "text" && p.text === "B");
    // The line runs from x = -1000, so axis B (x = 4250) stands 5250 along it.
    expect(b?.position.x).toBeCloseTo(5250);
    expect(sectionAxes(model, { ...section, line: undefined }, box)).toEqual([]);
  });

  it("titles the view in capitals at the bottom left, the graphic scale under it", () => {
    const drawn = sectionTitle(section, box, format);
    expect(texts(drawn)).toEqual(["CORTE A", "0", "0.5", "1", "2"]);
    const title = drawn.find((p): p is TextPrimitive => p.kind === "text");
    expect(title?.bold).toBe(true);
    expect(title?.position.y).toBeLessThan(0);
    expect(drawn.filter((p) => p.kind === "fill")).toHaveLength(3);
  });

  it("measures the building without the terrain or the site's ramp", () => {
    const ramp = { id: "r" as ElementId, kind: RAMP } as unknown as Element;
    const model: Model = { ...house(), elements: new Map([[ramp.id, ramp]]) };
    const line = (source: string, x: number): DrawingPrimitive => ({
      kind: "line",
      source: source as ElementId,
      a: { x: 0, y: 0 },
      b: { x, y: 3000 },
      style: "detail",
    });
    expect(drawnBox(model, [line("w", 5000), line("r", 20_000)])?.right).toBe(5000);
    expect(drawnBox(model, [line("r", 20_000)])).toBeUndefined();
  });
});
