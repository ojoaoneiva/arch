/// <reference lib="dom" />
/**
 * Artificial light in the realistic views (M7.5, M11.6, M11.7, ADR-081): every luminaire as a
 * three.js light in candelas. The plain ones are gathered by region of the picture (three's
 * clustered lighting), so a garden full of them costs little. The most important spots also have
 * a shadow, from a fixed number of lights made once: changing how many there are would compile
 * every shader again. Nothing indoors moves, so a shadow is drawn once and kept.
 *
 * When the camera makes another spot more important, the shadow of the old one fades out before
 * the new one's fades in, and both stay lit all along: nothing blinks.
 */
import {
  Color,
  Object3D,
  PointLight,
  SpotLight,
  SRGBColorSpace,
  type Lighting,
  type WebGPURenderer,
} from "three/webgpu";
import { ClusteredLighting } from "three/addons/lighting/ClusteredLighting.js";
import { candelas, lightColor, type Vec3 } from "@grafita/core";
import type { LightPlacement } from "@grafita/views";
import { bouncedLights } from "../bounced-light.ts";
import { chosenLights, switchedOn } from "../light-choice.ts";
import { fusedLights } from "../light-fusion.ts";
import { METRES_PER_MM, toScene } from "../realistic-geometry.ts";

export interface LightLimits {
  /** Lights lit at once. */
  readonly count: number;
  /** Spots with a shadow, and the side of each shadow's picture. */
  readonly shadows: number;
  readonly shadowMap: number;
  /** Lamps alike and closer than this (mm) light as one; 0: each on its own. */
  readonly fuse: number;
}

export interface LightState {
  /** 0 to 1. */
  readonly night: number;
  /** Multiplies every lamp (the environment's "luzes"). */
  readonly power: number;
  /** Model millimetres. */
  readonly eye: Vec3;
}

export interface ArtificialLights {
  readonly root: Object3D;
  /** Whether a shadow is still fading: another frame is due. */
  readonly apply: (state: LightState, ms: number) => boolean;
  /** Something the lights fall on changed: their shadows are drawn again. */
  readonly refresh: () => void;
  readonly dispose: () => void;
}

/** Lights the picture's regions can hold, and in one region at most. */
const MOST = 256;
const PER_CLUSTER = 96;

/** Gathers the plain lights by region; put on a renderer before it draws. */
export const clusterLights = (renderer: WebGPURenderer): void => {
  const lighting: Lighting = new ClusteredLighting(MOST, 32, 24, PER_CLUSTER);
  Object.assign(renderer, { lighting });
};

const FADE_MS = 220;
/** Candelas to the scene's own scale, whose evening sky is brighter than a true one. */
const GAIN = 0.1;

const WHITE = new Color(0xffffff);
/**
 * How far a warm lamp is brought to white, as a photographer's white balance (and the eye) does
 * in a room lit by warm lamps: as it is, 2700 K next to an evening sky would be orange.
 */
const WHITE_BALANCE = 0.42;

const colorOf = ({ light }: LightPlacement): Color => {
  const color = new Color().setRGB(...lightColor(light), SRGBColorSpace);
  // A colour chosen by hand is kept as chosen.
  return light.color === undefined ? color.lerp(WHITE, WHITE_BALANCE) : color;
};

const aimed = (spot: SpotLight, { at, toward, light }: LightPlacement): void => {
  const [x, y, z] = toScene(at);
  const [dx, dy, dz] = [toward.x, toward.z, -toward.y];
  // Ahead of its own body, which the near side of the shadow's picture also leaves out.
  spot.position.set(x + dx * 0.05, y + dy * 0.05, z + dz * 0.05);
  spot.target.position.set(x + dx, y + dy, z + dz);
  Object.assign(spot, {
    angle: (Math.min(light.beam, 170) * Math.PI) / 360,
    penumbra: light.softness,
    distance: light.range * METRES_PER_MM,
  });
};

const made = (placement: LightPlacement): SpotLight | PointLight => {
  const { light } = placement;
  const color = colorOf(placement);
  if (light.shape === "point") {
    const point = new PointLight(color, 0, light.range * METRES_PER_MM, 2);
    point.position.set(...toScene(placement.at));
    return point;
  }
  const spot = new SpotLight(color, 0);
  aimed(spot, placement);
  return spot;
};

interface Slot {
  readonly spot: SpotLight;
  holds: LightPlacement | undefined;
  /** 0 to 1: how dark its shadow is. */
  depth: number;
}

const slotOf = (size: number): Slot => {
  const spot = new SpotLight(0xffffff, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(size, size);
  Object.assign(spot.shadow, { autoUpdate: false, bias: -0.0004, normalBias: 0.02, radius: 3 });
  Object.assign(spot.shadow.camera, { near: 0.25 });
  return { spot, holds: undefined, depth: 0 };
};

const take = (slot: Slot, placement: LightPlacement): void => {
  Object.assign(slot, { holds: placement, depth: 0 });
  slot.spot.color.copy(colorOf(placement));
  aimed(slot.spot, placement);
  slot.spot.target.updateMatrixWorld();
  Object.assign(slot.spot.shadow, { needsUpdate: true });
};

/** One step of the slots towards the chosen spots; whether one is still fading. */
const settleSlots = (slots: readonly Slot[], wanted: readonly LightPlacement[], ms: number) => {
  const missing = wanted.filter((w) => !slots.some((s) => s.holds?.key === w.key));
  let fading = false;
  for (const slot of slots) {
    const stays = wanted.some((w) => w.key === slot.holds?.key);
    if (!stays && slot.depth <= 0) {
      const next = missing.shift();
      if (next === undefined) Object.assign(slot, { holds: undefined });
      else take(slot, next);
    }
    const goal = wanted.some((w) => w.key === slot.holds?.key) ? 1 : 0;
    const step = ms / FADE_MS;
    slot.depth = goal === 1 ? Math.min(1, slot.depth + step) : Math.max(0, slot.depth - step);
    Object.assign(slot.spot.shadow, { intensity: slot.depth });
    if (slot.depth !== goal || (goal === 0 && missing.length > 0)) fading = true;
  }
  return fading;
};

/**
 * Every lamp as a light of its own, for a renderer that follows the light (M11.17): no shadow
 * maps, no bounce added, and as strong as in the live views.
 */
export const plainLights = (
  lamps: readonly LightPlacement[],
  { night, power }: Pick<LightState, "night" | "power">,
): Object3D => {
  const root = new Object3D();
  for (const p of lamps) {
    const intensity = candelas(p.light) * GAIN * switchedOn(p, night) * power;
    if (intensity <= 0) continue;
    const light = made(p);
    Object.assign(light, { intensity });
    root.add(light);
    if (light instanceof SpotLight) root.add(light.target);
  }
  return root;
};

const casting = ({ light }: LightPlacement): boolean => light.shadow && light.shape === "spot";

export const artificialLights = (
  lamps: readonly LightPlacement[],
  limits: LightLimits,
): ArtificialLights => {
  const direct = fusedLights(lamps, limits.fuse);
  const placements = [...direct, ...bouncedLights(direct)];
  const root = new Object3D();
  const lights = new Map(placements.map((p) => [p.key, made(p)]));
  const spots = placements.filter(casting);
  const slots = Array.from({ length: Math.min(limits.shadows, spots.length) }, () =>
    slotOf(limits.shadowMap),
  );
  for (const light of [...lights.values(), ...slots.map((s) => s.spot)]) {
    root.add(light);
    if (light instanceof SpotLight) root.add(light.target);
  }
  let lit: ReadonlySet<string> = new Set();
  return {
    root,
    apply: ({ night, power, eye }, ms) => {
      const chosen = chosenLights(placements, eye, Math.min(MOST, limits.count), lit);
      lit = new Set(chosen.map((p) => p.key));
      const held = new Set(slots.flatMap((s) => (s.holds === undefined ? [] : [s.holds.key])));
      const wanted = chosenLights(spots, eye, slots.length, held);
      const fading = settleSlots(slots, wanted, ms);
      const shaded = new Set(slots.flatMap((s) => (s.holds === undefined ? [] : [s.holds.key])));
      const strength = (p: LightPlacement): number =>
        candelas(p.light) * GAIN * switchedOn(p, night) * power;
      for (const p of placements) {
        const on = lit.has(p.key) && !shaded.has(p.key) ? strength(p) : 0;
        Object.assign(lights.get(p.key) ?? {}, { intensity: on, visible: on > 0 });
      }
      for (const { spot, holds } of slots)
        Object.assign(spot, { intensity: holds === undefined ? 0 : strength(holds) });
      return fading;
    },
    refresh: () => {
      for (const { spot } of slots) Object.assign(spot.shadow, { needsUpdate: true });
    },
    dispose: () => {
      for (const light of lights.values()) light.dispose();
      for (const { spot } of slots) spot.dispose();
    },
  };
};
