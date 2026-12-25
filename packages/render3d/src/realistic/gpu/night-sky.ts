/// <reference lib="dom" />
/**
 * The night sky (M7.5). The physical sky (SkyMesh) models sunlight scattered by the air, so
 * once the sun is below the horizon it goes almost black; a real night sky is not (moonlight,
 * starlight and the glow of the city), and an architectural night view needs it: it is what
 * lights the model faintly from all around (through the environment map) and what the model
 * stands out against. This adds a deep blue glow, brighter towards the horizon, scaled by
 * `Environment.skyGlow` (strongest in the blue hour just after sunset).
 */
import { cameraPosition, mix, positionWorld, uniform, vec3, vec4 } from "three/tsl";
import type { UniformNode } from "three/webgpu";
import type { SkyMesh } from "three/addons/objects/SkyMesh.js";

/** Linear colours of the night sky overhead and at the horizon. */
const ZENITH = vec3(0.006, 0.011, 0.03);
const HORIZON = vec3(0.035, 0.045, 0.085);

/** Adds the night glow to `sky`; returns its strength (0 by day, 1 at night, 3 at twilight). */
export const withNightGlow = (sky: SkyMesh): UniformNode<"float"> => {
  const glow = uniform(0);
  const up = positionWorld.sub(cameraPosition).normalize().y.max(0);
  const colour = mix(HORIZON, ZENITH, up.sqrt());
  Object.assign(sky.material, { colorNode: sky.skyNode.add(vec4(colour.mul(glow), 0)) });
  return glow;
};
