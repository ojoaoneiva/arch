import { vec3, type ElementId } from "@grafita/core";
import { presetLight, type LightPlacement } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { chosenLights, switchedOn } from "./light-choice.ts";

const at = (key: string, x: number, patch: object = {}): LightPlacement => ({
  key,
  source: key as ElementId,
  at: vec3(x, 0, 2600),
  toward: vec3(0, 0, -1),
  floor: 0,
  light: { ...presetLight("spot-round"), ...patch },
});
const eye = vec3(0, 0, 1600);
const keys = (lights: readonly LightPlacement[]) => lights.map((l) => l.key);

describe("choosing lights (M11.7)", () => {
  it("takes every light when they fit, else the strong and near", () => {
    const lights = [at("far", 40_000), at("near", 2000), at("weak", 2000, { lumens: 5 })];
    expect(chosenLights(lights, eye, 3)).toBe(lights);
    expect(keys(chosenLights(lights, eye, 1))).toEqual(["near"]);
  });

  it("does not take turns between two alike as the camera sways", () => {
    const pair = [at("a", -5000), at("b", 5000)];
    const kept = new Set(["a"]);
    for (const x of [-400, 0, 400])
      expect(keys(chosenLights(pair, vec3(x, 0, 1600), 1, kept))).toEqual(["a"]);
    expect(keys(chosenLights(pair, vec3(5000, 0, 1600), 1, kept))).toEqual(["b"]);
  });

  it("comes on with the night, or stays on", () => {
    expect(switchedOn(at("a", 0), 0.3)).toBe(0.3);
    expect(switchedOn(at("a", 0, { switch: "on" }), 0)).toBe(1);
  });
});
