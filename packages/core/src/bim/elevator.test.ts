import { describe, expect, it } from "vitest";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { rotation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import { DEFAULT_ELEVATOR, ELEVATOR } from "./elevator.ts";
import { SLAB } from "./surfaces.ts";

const registry = (() => {
  const created = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  return created.value;
})();
const elevator = { ...DEFAULT_ELEVATOR, position: vec2(1000, 0) };
const slab = {
  boundary: [vec2(0, 0), vec2(5000, 0), vec2(5000, 4000)],
  offset: 0,
  thickness: 150,
};

describe("elevator and parapet (M5C.9)", () => {
  it("validates an elevator and refuses a door wider than the shaft", () => {
    expect(registry.validate(ELEVATOR, elevator).ok).toBe(true);
    expect(registry.validate(ELEVATOR, { ...elevator, doorWidth: 2000 }).ok).toBe(false);
    expect(registry.validate(ELEVATOR, { ...elevator, doorHeight: 4000 }).ok).toBe(false);
  });

  it("turns an elevator about a point", () => {
    const turned = registry.transform(ELEVATOR, elevator, rotation(vec2(0, 0), Math.PI / 2));
    expect(turned.ok && (turned.value["rotation"] as number)).toBeCloseTo(Math.PI / 2);
    expect(turned.ok && (turned.value["position"] as { y: number }).y).toBeCloseTo(1000);
  });

  it("keeps a slab without a parapet valid and takes one with a height", () => {
    expect(registry.validate(SLAB, slab).ok).toBe(true);
    expect(registry.validate(SLAB, { ...slab, parapet: 1100, parapetThickness: 150 }).ok).toBe(
      true,
    );
    expect(registry.validate(SLAB, { ...slab, parapet: -1 }).ok).toBe(false);
  });
});
