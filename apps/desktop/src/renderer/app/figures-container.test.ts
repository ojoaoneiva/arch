import { describe, expect, it } from "vitest";
import { figureOptions } from "./figures-container.tsx";

describe("Figuras picker (M9)", () => {
  it("offers every variant of the library's own plants, each with its picture", () => {
    const options = figureOptions((key, values) => `${key}:${values?.["n"] ?? ""}`);
    expect(options.map((o) => o.id)).toEqual([
      "coconut-palm#0",
      "coconut-palm#1",
      "coconut-palm#2",
    ]);
    expect(options.map((o) => o.image)).toEqual(
      [0, 1, 2].map((i) => `content/thumbs/coconut-palm-${String(i)}.webp`),
    );
    expect(options[1]?.label).toBe("figures.option:2");
  });
});
