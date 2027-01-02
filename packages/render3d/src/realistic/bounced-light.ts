/**
 * Light that bounces (M11.10, ADR-081). A lamp in the ceiling lights the floor, and the lit floor
 * lights the ceiling and the walls: without that an interior at night is black above the lamps.
 * Real-time renderers approximate it with lights of their own: where the lamps of a room hit
 * the floor, a wide one shines back up with the part the floor did not absorb. Lamps close to
 * each other share one. Under water the light scatters, so there it goes every way.
 *
 * It costs as much as any lamp without a shadow, needs nothing baked, and follows the lamps as
 * they move or dim. It does not know the walls, so it only reaches as far as a room.
 */
import { vec3, type Vec3 } from "@grafita/core";
import type { LightPlacement } from "@grafita/views";

/** What a light wooden or stone floor gives back. */
const ALBEDO = 0.45;
const MERGE_MM = 3200;
const OVER_FLOOR = 250;
const REACH = 7000;
const UP: Vec3 = vec3(0, 0, 1);

interface Patch {
  readonly first: LightPlacement;
  readonly at: Vec3;
  readonly lumens: number;
}

/** Where a lamp's light meets the floor, if it points down at one. */
const landing = ({ at, toward, floor, light }: LightPlacement): Vec3 | undefined => {
  const height = at.z - floor;
  if (light.shape !== "spot" || toward.z > -0.4 || height < 1000) return undefined;
  const way = height / -toward.z;
  if (way > light.range) return undefined;
  return vec3(at.x + toward.x * way, at.y + toward.y * way, floor + OVER_FLOOR);
};

const join = (patch: Patch, at: Vec3, lumens: number): void => {
  const t = lumens / (patch.lumens + lumens);
  const { at: from } = patch;
  Object.assign(patch, {
    at: vec3(from.x + (at.x - from.x) * t, from.y + (at.y - from.y) * t, from.z),
    lumens: patch.lumens + lumens,
  });
};

const fromFloors = (lights: readonly LightPlacement[]): LightPlacement[] => {
  const patches: Patch[] = [];
  for (const lamp of lights) {
    const at = landing(lamp);
    if (at === undefined) continue;
    const near = patches.find(
      (p) =>
        p.first.light.switch === lamp.light.switch &&
        Math.abs(p.at.z - at.z) < 1 &&
        Math.hypot(p.at.x - at.x, p.at.y - at.y) < MERGE_MM,
    );
    if (near === undefined) patches.push({ first: lamp, at, lumens: lamp.light.lumens });
    else join(near, at, lamp.light.lumens);
  }
  return patches.map(({ first, at, lumens }) => ({
    ...first,
    key: `${first.key}^`,
    at,
    toward: UP,
    light: {
      ...first.light,
      beam: 165,
      softness: 1,
      shadow: false,
      range: REACH,
      lumens: lumens * ALBEDO,
    },
  }));
};

/** A lamp below its level's floor, pointing along it: a pool's. */
const underWater = ({ at, floor, toward }: LightPlacement): boolean =>
  at.z < floor - 100 && Math.abs(toward.z) < 0.7;

const fromWater = (lights: readonly LightPlacement[]): LightPlacement[] =>
  lights.filter(underWater).map((lamp) => ({
    ...lamp,
    key: `${lamp.key}^`,
    at: vec3(lamp.at.x + lamp.toward.x * 1800, lamp.at.y + lamp.toward.y * 1800, lamp.at.z),
    light: {
      ...lamp.light,
      shape: "point",
      shadow: false,
      range: REACH,
      lumens: lamp.light.lumens * ALBEDO,
    },
  }));

export const bouncedLights = (lights: readonly LightPlacement[]): readonly LightPlacement[] => [
  ...fromFloors(lights),
  ...fromWater(lights),
];
