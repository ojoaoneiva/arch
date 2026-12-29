import { describe, expect, it } from "vitest";
import { compose, rotation, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import {
  DEFAULT_ENTOURAGE,
  ENTOURAGE_FIGURES,
  entourageDefinition,
  entourageSchema,
  type EntourageProps,
} from "./entourage.ts";

const person: EntourageProps = { ...DEFAULT_ENTOURAGE, position: vec2(1000, 0) };

describe("entourage (M10.27)", () => {
  it("accepts every figure and refuses what is not one", () => {
    for (const figure of ENTOURAGE_FIGURES)
      expect(entourageSchema.safeParse({ ...person, figure }).success).toBe(true);
    expect(entourageSchema.safeParse({ ...person, figure: "robot" }).success).toBe(false);
    expect(entourageSchema.safeParse({ ...person, scale: 0 }).success).toBe(false);
    expect(entourageSchema.safeParse({ ...person, onlyView: "x" }).success).toBe(false);
  });

  it("turns and moves like any placed element", () => {
    const turn = compose(rotation(vec2(0, 0), Math.PI / 2), translation(vec2(500, 0)));
    const moved = entourageDefinition.transform?.({ ...person }, turn) as unknown as EntourageProps;
    expect(moved.position.x).toBeCloseTo(500);
    expect(moved.position.y).toBeCloseTo(1000);
    expect(moved.rotation).toBeCloseTo(Math.PI / 2);
  });
});
