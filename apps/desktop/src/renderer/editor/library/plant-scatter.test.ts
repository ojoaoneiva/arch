import { describe, expect, it } from "vitest";
import { scatterPlants, type ScatterRequest } from "./plant-scatter.ts";

const BED: ScatterRequest = {
  area: [0, 0, 10_000, 5000],
  species: [
    { model: "fern", weight: 3, variants: 4 },
    { model: "calathea", weight: 1 },
  ],
  spacing: 500,
  density: 0.6,
  scale: [0.8, 1.2],
  seed: 7,
};

describe("plant scatter", () => {
  it("fills a bed inside its area, with the asked spread of scale and variants", () => {
    const plants = scatterPlants(BED);
    expect(plants.length).toBeGreaterThan(80);
    expect(plants.length).toBeLessThan(160);
    for (const p of plants) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(10_000);
      expect(p.y).toBeLessThanOrEqual(5000);
      expect(p.scale).toBeGreaterThanOrEqual(0.8);
      expect(p.scale).toBeLessThanOrEqual(1.2);
      if (p.model === "calathea") expect(p.variant).toBe(0);
    }
    const ferns = plants.filter((p) => p.model === "fern").length;
    expect(ferns / plants.length).toBeGreaterThan(0.6);
    expect(new Set(plants.filter((p) => p.model === "fern").map((p) => p.variant)).size).toBe(4);
  });

  it("gives the same bed for the same seed and another for another", () => {
    expect(scatterPlants(BED)).toEqual(scatterPlants(BED));
    expect(scatterPlants({ ...BED, seed: 8 })).not.toEqual(scatterPlants(BED));
  });

  it("plants nothing with no density or no species", () => {
    expect(scatterPlants({ ...BED, density: 0 })).toEqual([]);
    expect(scatterPlants({ ...BED, species: [] })).toEqual([]);
  });
});
