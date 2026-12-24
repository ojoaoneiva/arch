import { describe, expect, it } from "vitest";
import { DEFAULT_WINDOW } from "@grafita/core";
import { houseElements, id, modelOf } from "../bim/house.fixture.ts";
import { BIM_SOLIDS } from "./bim-solids.ts";
import { createSolidRegistry, deriveSolids } from "./solids.ts";

const frameZs = (props: object): number[] => {
  const elements = houseElements().map((e) =>
    e.id === id(21) ? { ...e, props: { ...e.props, ...props } } : e,
  );
  const solids = deriveSolids(modelOf(elements), createSolidRegistry(BIM_SOLIDS));
  const frame = solids.find((s) => s.source === id(21) && s.material === "frame");
  return [...new Set((frame?.mesh.positions ?? []).filter((_, i) => i % 3 === 2))].sort(
    (a, b) => a - b,
  );
};

describe("a window's frame in 3D (M5B.17)", () => {
  it("surrounds the glass from the sill to the head", () => {
    const zs = frameZs({});
    expect(zs[0]).toBe(DEFAULT_WINDOW.sill);
    expect(zs.at(-1)).toBe(DEFAULT_WINDOW.sill + DEFAULT_WINDOW.height);
  });

  it("puts the transom bar at the transom's height", () => {
    const top = DEFAULT_WINDOW.sill + DEFAULT_WINDOW.height;
    const zs = frameZs({ transom: { height: 300, operation: "awning" } });
    expect(zs).toContain(top - 300 - 25);
    expect(zs).toContain(top - 300 + 25);
  });
});
