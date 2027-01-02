import { describe, expect, it } from "vitest";
import { vec3, type ElementId, type Light, type Vec3 } from "@grafita/core";
import { presetLight, type LightPlacement } from "@grafita/views";
import { bouncedLights } from "./bounced-light.ts";

const lamp = (key: string, at: Vec3, toward: Vec3, light: Partial<Light> = {}): LightPlacement => ({
  key,
  source: key as ElementId,
  at,
  toward,
  light: { ...presetLight("spot-round"), lumens: 400, ...light },
  floor: 0,
});
const DOWN = vec3(0, 0, -1);

describe("bounced light", () => {
  it("shines back up from where a room's lamps meet the floor, one light for a pair", () => {
    const pair = [lamp("a", vec3(0, 0, 3000), DOWN), lamp("b", vec3(200, 0, 3000), DOWN)];
    const [up, ...more] = bouncedLights(pair);
    expect(more).toHaveLength(0);
    expect(up?.at).toMatchObject({ x: 100, y: 0, z: 250 });
    expect(up?.toward).toEqual(vec3(0, 0, 1));
    expect(up?.light).toMatchObject({ shadow: false });
    // Less than what came down.
    expect(up?.light.lumens).toBeGreaterThan(0);
    expect(up?.light.lumens).toBeLessThan(800);
  });

  it("keeps lamps far apart, or switched apart, in lights of their own", () => {
    const far = lamp("b", vec3(6000, 0, 3000), DOWN);
    const other = lamp("c", vec3(100, 0, 3000), DOWN, { switch: "on" });
    expect(bouncedLights([lamp("a", vec3(0, 0, 3000), DOWN), far, other])).toHaveLength(3);
  });

  it("has none for what points up, hangs too high or has no beam", () => {
    const spike = lamp("a", vec3(0, 0, 0), vec3(0, 0.5, 0.86));
    const tower = lamp("b", vec3(0, 0, 30_000), DOWN);
    const bulb = lamp("c", vec3(0, 0, 2000), DOWN, { shape: "point" });
    expect(bouncedLights([spike, tower, bulb])).toEqual([]);
  });

  it("scatters a pool's lamp through the water", () => {
    const [glow] = bouncedLights([lamp("a", vec3(0, 0, -600), vec3(1, 0, 0))]);
    expect(glow?.light.shape).toBe("point");
    expect(glow?.at).toMatchObject({ x: 1800, z: -600 });
  });
});
