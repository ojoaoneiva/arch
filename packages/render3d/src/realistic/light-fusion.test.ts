import { vec3, type ElementId } from "@grafita/core";
import { presetLight, type LightPlacement } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { fusedLights } from "./light-fusion.ts";

const at = (key: string, x: number, patch: object = {}): LightPlacement => ({
  key,
  source: key as ElementId,
  at: vec3(x, 0, 2600),
  toward: vec3(0, 0, -1),
  floor: 0,
  light: { ...presetLight("spot-round"), lumens: 300, shadow: false, ...patch },
});

describe("twin lamps as one (M11.7)", () => {
  it("joins a pair halfway, as strong as both, with the shadow of either", () => {
    const [one, ...rest] = fusedLights([at("a", 0), at("b", 140, { shadow: true })], 400);
    expect(rest).toEqual([]);
    expect(one).toMatchObject({ key: "a", at: { x: 70 }, light: { lumens: 600, shadow: true } });
  });

  it("leaves those apart or different, and all of them when not asked", () => {
    const lights = [at("a", 0), at("far", 900), at("warm", 100, { kelvin: 2000 })];
    expect(fusedLights(lights, 400)).toEqual(lights);
    expect(fusedLights([at("a", 0), at("b", 140)], 0)).toHaveLength(2);
  });
});
