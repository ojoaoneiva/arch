import { describe, expect, it } from "vitest";
import { vec3 } from "@grafita/core";
import {
  blendEnvironment,
  duskOf,
  environmentOf,
  smoothstep,
  WEATHERS,
  type EnvironmentInput,
  skyGlowOf,
} from "./environment.ts";

const noon: EnvironmentInput = { sun: vec3(0, -0.5, 0.86), weather: "clear", wind: 0.3 };
const dusk: EnvironmentInput = { ...noon, sun: vec3(0.9, 0, 0.03) };
const night: EnvironmentInput = { ...noon, sun: vec3(0.3, 0.3, -0.9) };

describe("environment", () => {
  it("eases between edges", () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smoothstep(0, 1, 2)).toBe(1);
  });

  it("lights a clear noon with a strong white sun and no artificial light", () => {
    const e = environmentOf(noon);
    expect(e.lightIntensity).toBeGreaterThan(5);
    expect(e.lightColor[2]).toBeGreaterThan(0.85);
    expect(e.night).toBe(0);
    expect(e.exposure).toBeCloseTo(0.5);
    expect(e.lightDirection.z).toBeCloseTo(0.86, 1);
  });

  it("turns the sun warm and weak at dusk, with the lights coming on", () => {
    const e = environmentOf(dusk);
    expect(e.lightIntensity).toBeLessThan(environmentOf(noon).lightIntensity / 2);
    expect(e.lightColor[2]).toBeLessThan(0.6);
    expect(e.night).toBeGreaterThan(0);
    expect(e.night).toBeLessThan(1);
    expect(e.rayleigh).toBeGreaterThan(1.6);
  });

  it("keeps the sky glowing after sunset, brightest in the blue hour", () => {
    expect(skyGlowOf(0.5)).toBe(0);
    expect(skyGlowOf(-0.035)).toBeCloseTo(3, 1);
    expect(skyGlowOf(-0.5)).toBe(1);
    // Once the sun is under, never darker than at full night.
    for (let z = -0.04; z > -0.3; z -= 0.01) expect(skyGlowOf(z)).toBeGreaterThanOrEqual(1);
  });

  it("colours the sky just after sunset, unless it is covered (M11.8)", () => {
    expect(duskOf(0.1)).toBe(0);
    expect(duskOf(-0.05)).toBeCloseTo(1, 1);
    expect(duskOf(-0.3)).toBe(0);
    const late = { ...noon, sun: vec3(1, 0, -0.05) };
    const clear = environmentOf(late);
    expect(clear.dusk).toBeGreaterThan(0.9);
    expect(clear.night).toBeGreaterThan(0.7);
    expect(environmentOf({ ...late, weather: "overcast" }).dusk).toBeLessThan(clear.dusk / 2);
  });

  it("makes a night of cold moonlight, a dim blue sky and full lights", () => {
    const e = environmentOf(night);
    const day = environmentOf(noon);
    expect(e.night).toBe(1);
    expect(e.lightDirection.z).toBeGreaterThan(0.3);
    expect(e.lightColor[2]).toBeGreaterThan(e.lightColor[0]);
    expect(e.lightIntensity).toBeLessThan(day.lightIntensity / 10);
    // The night sky is dim by itself (night-sky.ts), so its light is taken at full strength.
    expect(e.skyLight).toBe(1);
    expect(e.exposure).toBeGreaterThan(day.exposure * 3);
    expect(e.fogColor[2]).toBeGreaterThan(e.fogColor[0]);
    expect(e.fogColor[0]).toBeLessThan(0.1);
  });

  it("lets the weather change the light, the fog and the ground", () => {
    const looks = WEATHERS.map((weather) => environmentOf({ ...noon, weather }));
    const [clear, partly, overcast, fog, rain] = looks as [
      (typeof looks)[0],
      (typeof looks)[0],
      (typeof looks)[0],
      (typeof looks)[0],
      (typeof looks)[0],
    ];
    expect(partly.lightIntensity).toBeLessThan(clear.lightIntensity);
    expect(overcast.lightIntensity).toBeLessThan(clear.lightIntensity / 4);
    expect(overcast.shadowSoftness).toBeGreaterThan(clear.shadowSoftness);
    expect(overcast.skyLight).toBeGreaterThan(clear.skyLight);
    expect(fog.fogFar).toBeLessThan(100);
    expect(rain.rain).toBe(1);
    expect(rain.wetness).toBe(1);
    expect(clear.wetness).toBe(0);
    expect(environmentOf({ ...noon, wind: 3 }).wind).toBe(1);
  });

  it("blends two environments, renormalizing directions", () => {
    const a = environmentOf(noon);
    const b = environmentOf({ ...noon, weather: "overcast" });
    const half = blendEnvironment(a, b, 0.5);
    expect(half.lightIntensity).toBeCloseTo((a.lightIntensity + b.lightIntensity) / 2);
    expect(blendEnvironment(a, b, 0)).toEqual(a);
    const swing = blendEnvironment(environmentOf(noon), environmentOf(dusk), 0.5);
    expect(Math.hypot(swing.skySun.x, swing.skySun.y, swing.skySun.z)).toBeCloseTo(1);
    expect(swing.lightColor[1]).toBeGreaterThan(0.7);
  });

  it("survives a zero sun vector", () => {
    expect(environmentOf({ ...noon, sun: vec3(0, 0, 0) }).skySun.z).toBe(0);
  });
});
