import type { ElementId, View } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { house, id } from "../bim/house.fixture.ts";
import { deriveSolids } from "../solids/solids.ts";
import { planView, registries } from "../testing/view-testing.ts";
import { deriveView } from "./derive-view.ts";
import { PLAIN_FORMAT } from "./view-format.ts";

const WALL = id(10);
const DOOR = id(20);

const sources = (view: View): ReadonlySet<ElementId> =>
  new Set(deriveView(house(), view, registries, PLAIN_FORMAT).map((p) => p.source));

const section: Partial<View> = {
  kind: "section",
  line: { a: { x: -1000, y: 2000 }, b: { x: 6000, y: 2000 } },
};

describe("elements hidden in a view (M11.4)", () => {
  it("leaves them, and what they host, out of a plan", () => {
    expect(sources(planView())).toContain(WALL);
    const hidden = sources(planView({ concealed: [WALL] }));
    expect(hidden.has(WALL) || hidden.has(DOOR)).toBe(false);
    // The room still closes against the hidden wall.
    expect(hidden).toContain(id(30));
    expect(hidden).toContain(id(11));
  });

  it("leaves them out of a section", () => {
    const side = id(11);
    expect(sources(planView(section))).toContain(side);
    expect(sources(planView({ ...section, concealed: [side] }))).not.toContain(side);
  });

  it("leaves them out of the 3D solids", () => {
    const model = house();
    const all = deriveSolids(model, registries.solids, {});
    const some = deriveSolids(model, registries.solids, { hidden: new Set([WALL, DOOR]) });
    expect(all.some((s) => s.source === WALL)).toBe(true);
    expect(some.some((s) => s.source === WALL || s.covers === WALL)).toBe(false);
    expect(some.some((s) => s.source === id(11))).toBe(true);
  });
});
