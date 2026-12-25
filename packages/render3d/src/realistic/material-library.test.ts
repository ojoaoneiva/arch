import { describe, expect, it } from "vitest";
import { FINISH_MATERIALS, finishMaterial } from "@grafita/views";
import { finishRecipe } from "./material-library.ts";
import { SURFACE_RECIPES } from "./surface-recipes.ts";

const recipeOf = (id: string) => {
  const finish = finishMaterial(id);
  if (finish === undefined) throw new Error(id);
  return finishRecipe(finish, SURFACE_RECIPES[finish.group]);
};

describe("material library (M7.7)", () => {
  it("lays tiles of the finish's size with thin grout joints, whole tiles per texture", () => {
    const tile = recipeOf("tile-23");
    expect(tile.joints).toEqual({ across: 5, along: 5, width: 0.003 / 0.23 });
    expect(tile.size).toBeCloseTo(1.15);
    const big = recipeOf("porcelain-90");
    expect(big.joints?.across).toBe(1);
    expect(big.size).toBeCloseTo(0.9);
  });

  it("lays herringbone as strips of its width and length with shifted joints", () => {
    const wood = recipeOf("wood-herringbone");
    const joints = wood.joints ?? { across: 0, along: 0, width: 0 };
    expect(wood.size / joints.across).toBeCloseTo(0.09);
    expect(wood.size / joints.along).toBeCloseTo(0.45);
    expect(joints.along).toBeLessThan(joints.across);
  });

  it("follows the sheen and the relief", () => {
    const [glazed, cement, paint, textured] = [
      "tile-48",
      "burnt-cement",
      "white-paint",
      "texture-paint",
    ].map(recipeOf) as [
      ReturnType<typeof recipeOf>,
      ReturnType<typeof recipeOf>,
      ReturnType<typeof recipeOf>,
      ReturnType<typeof recipeOf>,
    ];
    expect(glazed.roughness[0]).toBeLessThan(cement.roughness[0]);
    expect(cement.roughness[0]).toBeLessThan(paint.roughness[0]);
    expect(textured.bump).toBeGreaterThan(paint.bump);
    expect(paint.joints).toBeUndefined();
  });

  it("gives every catalog finish one recipe, the same object each time", () => {
    for (const finish of FINISH_MATERIALS) {
      const base = SURFACE_RECIPES[finish.group];
      expect(finishRecipe(finish, base)).toBe(finishRecipe({ ...finish }, base));
    }
  });
});
