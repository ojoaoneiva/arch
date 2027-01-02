/// <reference lib="dom" />
/**
 * The sky once the sun is gone (M7.5, M11.8). The physical sky (SkyMesh) models sunlight
 * scattered by the air, so with the sun below the horizon it goes almost black; a real one does
 * not, and an evening view needs it: it is what lights the model from all around (through the
 * environment map), what glass and water mirror, and what the model stands out against.
 *
 * - Night: a deep blue glow, brighter towards the horizon (`Environment.skyGlow`).
 * - Dusk (`Environment.dusk`): the air overhead is still lit and blue; near the horizon the
 *   light has crossed so much air that only red is left, a pink band strongest where the sun
 *   went down; thin violet clouds lie across it. It takes the place of both other skies.
 */
import {
  cameraPosition,
  mix,
  mx_fractal_noise_float,
  positionWorld,
  smoothstep,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Node, UniformNode } from "three/webgpu";
import type { SkyMesh } from "three/addons/objects/SkyMesh.js";
import {
  DUSK_BAND,
  DUSK_CLOUD,
  DUSK_HIGH,
  DUSK_MIDDLE,
  NIGHT_HORIZON,
  NIGHT_ZENITH,
} from "../../environment/evening-colors.ts";

const ZENITH = vec3(...NIGHT_ZENITH);
const HORIZON = vec3(...NIGHT_HORIZON);
const HIGH = vec3(...DUSK_HIGH);
const MIDDLE = vec3(...DUSK_MIDDLE);
const BAND = vec3(...DUSK_BAND);
const CLOUD = vec3(...DUSK_CLOUD);

export interface EveningSky {
  /** 0 by day, 1 at night, 3 at twilight. */
  readonly glow: UniformNode<"float">;
  readonly dusk: UniformNode<"float">;
}

const clouds = (direction: Node<"vec3">): Node<"float"> => {
  // A flat layer of cloud seen from under it: streets that close up towards the horizon.
  const at = direction.xz.div(direction.y.max(0).add(0.16));
  const noise = mx_fractal_noise_float(vec2(at.x.mul(0.55), at.y.mul(1.5)), 4);
  const fading = smoothstep(0.01, 0.12, direction.y);
  return smoothstep(0.12, 0.6, noise).mul(0.75).mul(fading);
};

const duskSky = (sky: SkyMesh, direction: Node<"vec3">): Node<"vec3"> => {
  const up = direction.y.max(0);
  const sun = sky.sunPosition.xz.normalize();
  const towards = direction.xz.normalize().dot(sun).mul(0.5).add(0.5);
  const air = mix(MIDDLE, HIGH, smoothstep(0.08, 0.75, up));
  const band = smoothstep(0.24, 0, up).mul(towards.mul(0.75).add(0.25));
  return mix(mix(air, BAND, band), CLOUD, clouds(direction));
};

/** Gives `sky` its evening; returns how strong each part is. */
export const withEvening = (sky: SkyMesh): EveningSky => {
  const glow = uniform(0);
  const dusk = uniform(0);
  const direction = positionWorld.sub(cameraPosition).normalize();
  const night = mix(HORIZON, ZENITH, direction.y.max(0).sqrt()).mul(glow);
  const lit = mix(sky.skyNode.rgb.add(night), duskSky(sky, direction), dusk);
  Object.assign(sky.material, { colorNode: vec4(lit, 1) });
  return { glow, dusk };
};
