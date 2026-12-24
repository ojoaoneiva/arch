import { describe, expect, it } from "vitest";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { rotation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import { DEFAULT_VEGETATION, SPECIES_SIZE, VEGETATION, VEGETATION_SPECIES } from "./vegetation.ts";

const registry = (() => {
  const created = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  return created.value;
})();
const tree = { ...DEFAULT_VEGETATION, position: vec2(2000, 0) };

describe("vegetation (M5C.17)", () => {
  it("validates a tree of every species at its usual size", () => {
    for (const species of VEGETATION_SPECIES)
      expect(registry.validate(VEGETATION, { ...tree, species, ...SPECIES_SIZE[species] }).ok).toBe(
        true,
      );
  });

  it("refuses an unknown species, a giant and a seed that is not a whole number", () => {
    expect(registry.validate(VEGETATION, { ...tree, species: "palm" }).ok).toBe(false);
    expect(registry.validate(VEGETATION, { ...tree, height: 80_000 }).ok).toBe(false);
    expect(registry.validate(VEGETATION, { ...tree, seed: 1.5 }).ok).toBe(false);
    expect(registry.validate(VEGETATION, { ...tree, canopy: 0 }).ok).toBe(false);
  });

  it("moves and turns a tree about a point", () => {
    const turned = registry.transform(VEGETATION, tree, rotation(vec2(0, 0), Math.PI / 2));
    expect(turned.ok && (turned.value["position"] as { x: number }).x).toBeCloseTo(0);
    expect(turned.ok && (turned.value["position"] as { y: number }).y).toBeCloseTo(2000);
    expect(turned.ok && (turned.value["rotation"] as number)).toBeCloseTo(Math.PI / 2);
  });
});
