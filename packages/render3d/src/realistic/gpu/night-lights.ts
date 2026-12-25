/// <reference lib="dom" />
/**
 * Artificial light at night (M7.5): the model's luminaires become point lights. A GPU shades a
 * handful of point lights per pixel comfortably, not hundreds, so only the `count` luminaires
 * nearest the camera are lit, and they follow the camera as it moves. Warm white, fading with
 * the square of the distance like real lamps; no shadows (each would cost six shadow maps).
 */
import { Object3D, PointLight } from "three";
import type { Vec3 } from "@grafita/core";
import { nearest } from "../../live/solid-batches.ts";
import { toScene } from "../realistic-geometry.ts";

const WARM = 0xffd2a1;
/** Candela of a lamp at full night (about a 60 W bulb's). */
const CANDELA = 60;

export interface NightLights {
  readonly root: Object3D;
  /** `night` 0 to 1; `eye` in model millimetres. */
  readonly apply: (night: number, eye: Vec3) => void;
  readonly dispose: () => void;
}

export const nightLights = (luminaires: readonly Vec3[], count: number): NightLights => {
  const root = new Object3D();
  const lights = Array.from({ length: Math.min(count, luminaires.length) }, () => {
    const light = new PointLight(WARM, 0, 9, 2);
    root.add(light);
    return light;
  });
  return {
    root,
    apply: (night, eye) => {
      const chosen = nearest(luminaires, eye, lights.length);
      lights.forEach((light, i) => {
        const at = chosen[i];
        Object.assign(light, { visible: night > 0.01 && at !== undefined });
        if (at === undefined) return;
        light.position.set(...toScene(at));
        Object.assign(light, { intensity: night * CANDELA });
      });
    },
    dispose: () => {
      lights.forEach((light) => {
        light.dispose();
      });
    },
  };
};
