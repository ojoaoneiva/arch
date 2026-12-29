import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { libraryEntries } from "./catalog.ts";
import { plantFigure, type FigureAngle, type PlantFigure } from "./figures.ts";
import { sectionOf } from "./search.ts";

const ANGLES: readonly FigureAngle[] = ["top", "side", "iso"];
const MAX_POINTS = 620;
const BUDGET = 650 * 1024;

const plants = libraryEntries().flatMap((e) =>
  e.kind === "model" && sectionOf(e) === "vegetation"
    ? e.variants.map((v, variant) => ({ id: e.id, variant, height: v.size[2] }))
    : [],
);

const points = (figure: PlantFigure): number =>
  figure.bands.flatMap((b) => b.shapes.flat()).reduce((sum, ring) => sum + ring.length / 2, 0);

describe("the illustrated figures of the plants (M10.26)", () => {
  it("has the 126 drawings: every variant from above, the side and at 35°", () => {
    const drawings = plants.flatMap(({ id, variant }) =>
      ANGLES.map((angle) => plantFigure(id, variant, angle)),
    );
    expect(drawings).toHaveLength(126);
    expect(drawings.every((d) => d !== undefined && d.bands.length > 0)).toBe(true);
    expect(Math.max(...drawings.map((d) => (d === undefined ? 0 : points(d))))).toBeLessThanOrEqual(
      MAX_POINTS,
    );
  });

  it("keeps every drawing within the package's budget", () => {
    expect(statSync(new URL("./plant-figures.json", import.meta.url)).size).toBeLessThan(BUDGET);
  });

  it("draws the side as tall as the model", () => {
    for (const { id, variant, height } of plants) {
      const side = plantFigure(id, variant, "side");
      if (side === undefined) throw new Error(id);
      const tops = side.bands.flatMap((b) =>
        b.shapes.flat().flatMap((ring) => ring.filter((_, i) => i % 2 === 1)),
      );
      const drawn = Math.max(...tops) * side.unit;
      expect(Math.abs(drawn - height) / height, `${id} ${String(variant)}`).toBeLessThan(0.08);
    }
  });

  it("has leaves in every plant and none for a model that is not one", () => {
    for (const { id, variant } of plants)
      expect(plantFigure(id, variant, "top")?.bands.some((b) => b.family === "leaf")).toBe(true);
    expect(plantFigure("sofa-modern", 0, "side")).toBeUndefined();
  });
});
