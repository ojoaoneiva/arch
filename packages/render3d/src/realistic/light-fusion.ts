/**
 * Twin lamps as one (M11.7): ceilings have their spots in pairs a hand apart, and from the floor
 * a pair is one light twice as strong. Every lamp that reaches a pixel costs the GPU, so the
 * lighter qualities light each pair with one.
 */
import { vec3 } from "@grafita/core";
import type { LightPlacement } from "@grafita/views";

const alike = (a: LightPlacement, b: LightPlacement, apart: number): boolean =>
  Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y, a.at.z - b.at.z) < apart &&
  Math.hypot(a.toward.x - b.toward.x, a.toward.y - b.toward.y, a.toward.z - b.toward.z) < 0.01 &&
  a.light.shape === b.light.shape &&
  a.light.switch === b.light.switch &&
  a.light.beam === b.light.beam &&
  a.light.kelvin === b.light.kelvin &&
  a.light.color === b.light.color;

/** Halfway by strength; its shadow if either has one. */
const joined = (a: LightPlacement, b: LightPlacement): LightPlacement => {
  const lumens = a.light.lumens + b.light.lumens;
  const t = lumens > 0 ? b.light.lumens / lumens : 0;
  const mid = (from: number, to: number): number => from + (to - from) * t;
  return {
    ...a,
    at: vec3(mid(a.at.x, b.at.x), mid(a.at.y, b.at.y), mid(a.at.z, b.at.z)),
    light: {
      ...a.light,
      lumens,
      range: Math.max(a.light.range, b.light.range),
      shadow: a.light.shadow || b.light.shadow,
    },
  };
};

/** The lights with those alike and closer than `apart` (mm) joined; 0 leaves them be. */
export const fusedLights = (
  lights: readonly LightPlacement[],
  apart: number,
): readonly LightPlacement[] => {
  if (apart <= 0) return lights;
  const out: LightPlacement[] = [];
  for (const light of lights) {
    const twin = out.findIndex((o) => alike(o, light, apart));
    if (twin < 0) out.push(light);
    else out[twin] = joined(out[twin] as LightPlacement, light);
  }
  return out;
};
