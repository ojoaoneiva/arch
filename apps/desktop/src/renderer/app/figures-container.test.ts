import { describe, expect, it } from "vitest";
import { figureOptions } from "./figures-container.tsx";

/**
 * Variants of each plant in the library, in catalog order: three each of the scanned ones
 * (ADR-065, ADR-067), one of those made in Blender (ADR-087).
 */
const PLANTS: readonly (readonly [string, number])[] = [
  ...[
    "coconut-palm",
    "beccariophoenix",
    "areca",
    "licuala",
    "ficus",
    "tipuana",
    "olive",
    "oak",
    "pandanus",
    "cordyline",
    "boxwood",
    "banana",
    "guzmania",
    "stachys",
  ].map((id) => [id, 3] as const),
  ["coconut-tall", 1],
  ["tropical-tree", 1],
  ["banana-tree", 1],
];

describe("Figuras picker (M9)", () => {
  it("offers every variant of the library's plants, each with its picture", () => {
    const options = figureOptions((key, values) => `${key}:${values?.["n"] ?? ""}`);
    const ids = PLANTS.flatMap(([id, n]) =>
      Array.from({ length: n }, (_, i) => `${id}#${String(i)}`),
    );
    expect(options.map((o) => o.id)).toEqual(ids);
    expect(options.map((o) => o.image)).toEqual(
      ids.map((id) => `content/thumbs/${id.replace("#", "-")}.webp`),
    );
    expect(options[1]?.label).toBe("figures.option:2");
  });
});
