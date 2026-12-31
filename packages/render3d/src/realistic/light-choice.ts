/**
 * Which lights matter most for a camera (M11.7, ADR-081): the strong ones near it. The GPU goes
 * through many plain lights cheaply (each part of the picture tests only those that reach it),
 * but a light with a shadow draws the scene again from where it stands, so only a few have one.
 */
import { candelas, type Vec3 } from "@grafita/core";
import type { LightPlacement } from "@grafita/views";

const METRE = 0.001;

/** How strongly it falls on something halfway to the camera; never infinite up close. */
export const importance = ({ at, light }: LightPlacement, eye: Vec3): number => {
  const [x, y, z] = [at.x - eye.x, at.y - eye.y, at.z - eye.z];
  const metres = Math.hypot(x, y, z) * METRE;
  // A narrow spot is no more important than a wide one of the same lamp: its strength counts
  // by its root, or a garden's spikes would take every shadow from the rooms.
  return Math.sqrt(candelas(light)) / (1 + metres * metres * 0.05);
};

/** How much better a light must be to take another's place, so two alike do not take turns. */
const HOLD = 1.35;

/** The `count` that matter most; those in `kept` give way only to a clearly better one. */
export const chosenLights = (
  lights: readonly LightPlacement[],
  eye: Vec3,
  count: number,
  kept: ReadonlySet<string> = new Set(),
): readonly LightPlacement[] => {
  if (lights.length <= count) return lights;
  return lights
    .map((light) => ({
      light,
      score: importance(light, eye) * (kept.has(light.key) ? HOLD : 1),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ light }) => light);
};

/** 0 to 1: how far a light is on when it is this much night. */
export const switchedOn = ({ light }: LightPlacement, night: number): number =>
  light.switch === "on" ? 1 : night;
