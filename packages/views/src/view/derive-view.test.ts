import { describe, expect, it } from "vitest";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { deriveView } from "./derive-view.ts";
import { hiddenCategories } from "./categories.ts";
import { insetRing } from "./plan-finishes.ts";
import { openingTags } from "./plan-tags.ts";
import { markerLabel } from "./markers.ts";
import { signOf } from "./level-marks.ts";
import { PLAIN_FORMAT } from "./view-format.ts";
import { house, LEVEL, planView, registries, technicalHouse } from "../testing/view-testing.ts";

const texts = (drawn: readonly DrawingPrimitive[]): string[] =>
  drawn.filter((p): p is TextPrimitive => p.kind === "text").map((p) => p.text);

const derive = (patch: Parameters<typeof planView>[0], model = technicalHouse()) =>
  deriveView(model, planView(patch), registries, PLAIN_FORMAT);

describe("saved plan views", () => {
  it("the base plan tags doors and windows and marks floor levels", () => {
    const drawn = texts(derive({ template: "base" }));
    expect(drawn).toEqual(expect.arrayContaining(["P1", "J1", "-0.02"]));
    expect(drawn).not.toContain("1C");
  });

  it("numbers openings by size, the same size sharing a code", () => {
    const tags = openingTags(house(), LEVEL, PLAIN_FORMAT);
    expect([...tags.values()].map((t) => t.code).sort()).toEqual(["J1", "P1"]);
  });

  it("the plan of finishes shows the code box and a baseboard line, without furniture", () => {
    const drawn = derive({ template: "finishes" });
    expect(texts(drawn)).toEqual(expect.arrayContaining(["01", "02"]));
    expect(drawn.some((p) => p.kind === "line" && p.style === "note")).toBe(true);
    expect(drawn.some((p) => p.source === "00000000-0000-4000-8000-000000000020")).toBe(false);
  });

  it("the electrical plan shows outlets with circuits, in red for 220 V, and no luminaires", () => {
    const drawn = derive({ template: "electrical" });
    const circuits = drawn.filter((p): p is TextPrimitive => p.kind === "text" && p.text === "1C");
    expect(circuits.map((p) => p.style).sort()).toEqual(["electrical", "note"]);
    expect(texts(drawn)).not.toContain("GU10 7 W");
  });

  it("the lighting plan writes luminaire specifications", () => {
    expect(texts(derive({ template: "lighting" }))).toContain("GU10 7 W");
  });

  it("the ceiling plan shows ceiling finish and height and tints a lowered ceiling", () => {
    const drawn = derive({ kind: "ceiling" });
    expect(texts(drawn)).toEqual(expect.arrayContaining(["ceiling.drop", "ceiling.height 2.50 m"]));
    expect(drawn.some((p) => p.kind === "fill" && p.tone === "ceiling")).toBe(true);
  });

  it("hides the categories the user hid and scales texts with the view's scale", () => {
    const hidden = derive({ hidden: ["rooms"] });
    expect(texts(hidden)).not.toContain("Sala");
    const big = derive({ scale: 100 }).filter((p): p is TextPrimitive => p.kind === "text");
    const normal = derive({}).filter((p): p is TextPrimitive => p.kind === "text");
    expect((big[0]?.height ?? 0) / (normal[0]?.height ?? 1)).toBeCloseTo(2);
    expect(hiddenCategories(planView({ kind: "ceiling" })).has("furniture")).toBe(true);
  });

  it("draws section marks of the level's sections, labelled with their name's last word", () => {
    const base = technicalHouse();
    const section = planView({
      id: "00000000-0000-4000-8000-00000000cccc" as never,
      name: "Corte AA",
      kind: "section",
      line: { a: { x: -500, y: 2000 }, b: { x: 5500, y: 2000 } },
    });
    const model = { ...base, views: new Map([[section.id, section]]) };
    expect(texts(derive({}, model))).toContain("AA");
    expect(markerLabel(section)).toBe("AA");
    const elevation = { ...section, kind: "elevation" as const };
    const withElevation = { ...base, views: new Map([[elevation.id, elevation]]) };
    expect(texts(derive({}, withElevation))).toContain("AA");
    const drawn = deriveView(model, section, registries, PLAIN_FORMAT);
    expect(texts(drawn).some((t) => t.startsWith("TÉRREO"))).toBe(true);
    // The section adds its title, the view's name in capitals (M5C.14).
    expect(texts(drawn)).toContain("CORTE AA");
    // The level mark stands at the left of the building, and a ground band runs under it.
    const level = drawn.find((p): p is TextPrimitive => p.kind === "text" && p.text === "TÉRREO");
    expect(level?.position.x).toBeLessThan(0);
    const ground = drawn.filter(
      (p) => p.kind === "fill" && p.source === (LEVEL as never) && p.ring.length === 4,
    );
    expect(ground).toHaveLength(1);
  });

  it("insets a ring and writes level signs", () => {
    const ring = insetRing(
      [
        { x: 0, y: 0 },
        { x: 0, y: 100 },
        { x: 100, y: 100 },
        { x: 100, y: 0 },
      ],
      10,
    );
    expect(ring.map((p) => [Math.round(p.x), Math.round(p.y)])).toContainEqual([10, 10]);
    expect([signOf(1), signOf(0), signOf(-1)]).toEqual(["+", "±", ""]);
  });
});
