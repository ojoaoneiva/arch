/// <reference lib="dom" />
/**
 * The scene around the realistic content (M5C.16, M7.5, M7.6), in metres with Y up
 * (realistic-geometry.ts), shared by the live view and the render:
 *
 * - a physical sky (three.js SkyMesh): the colour of the air from the sun's height, Rayleigh
 *   scattering (blue overhead, pale at the horizon), Mie scattering (the glow around the sun)
 *   and clouds whose cover follows the weather; below the horizon it darkens into a deep blue
 *   night (night-sky.ts);
 * - the same sky blurred into an environment map (PMREM: one copy per roughness level), which
 *   lights every surface from all around and is what glass and wet floors reflect; it is made
 *   again when the sky changes;
 * - the light that casts shadows: the sun by day, a faint moon by night, with a shadow map
 *   fitted to the model (sun-light.ts) whose blur follows the clouds;
 * - a lawn around the model to the horizon, fading into fog whose distance and colour follow
 *   the weather and the hour.
 *
 * Everything comes from an `Environment` (environment.ts), so a change of hour or weather is a
 * call to `apply`.
 */
import {
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  Mesh,
  type Object3D,
  Scene,
  Vector3,
} from "three";
import { PMREMGenerator, type WebGPURenderer } from "three/webgpu";
import { SkyMesh } from "three/addons/objects/SkyMesh.js";
import { vec3 } from "@grafita/core";
import type { Environment } from "../../environment/environment.ts";
import type { Bounds } from "../../scene/camera-math.ts";
import { sphereOf } from "../../scene/camera-math.ts";
import { sunSetup } from "../../scene/sun-light.ts";
import { METRES_PER_MM, toScene } from "../realistic-geometry.ts";
import { GROUND_COLOR, GROUND_RECIPE } from "../surface-recipes.ts";
import type { MaterialSet } from "./realistic-materials.ts";
import { withNightGlow } from "./night-sky.ts";
import { WIND } from "./wind.ts";
import { setFoliageSun } from "./foliage-light.ts";
import { daylightFor } from "./daylight.ts";

const SKY_SIZE = 3000;
const GROUND_RADIUS = 700;

const lightOf = (shadowMap: number): DirectionalLight => {
  const light = new DirectionalLight(0xffffff, 1);
  light.castShadow = true;
  light.shadow.mapSize.set(shadowMap, shadowMap);
  light.shadow.bias = -0.0003;
  return light;
};

const placeLight = (light: DirectionalLight, env: Environment, bounds: Bounds): void => {
  const setup = sunSetup(env.lightDirection, sphereOf(bounds));
  light.color.setRGB(...env.lightColor);
  Object.assign(light, { intensity: env.lightIntensity });
  light.position.set(...toScene(setup.position));
  light.target.position.set(...toScene(setup.target));
  const half = setup.halfSize * METRES_PER_MM;
  const box = light.shadow.camera;
  Object.assign(box, { left: -half, right: half, top: half, bottom: -half, near: 0.1 });
  box.far = setup.far * METRES_PER_MM;
  box.updateProjectionMatrix();
  const texel = (setup.halfSize * 2 * METRES_PER_MM) / light.shadow.mapSize.x;
  Object.assign(light.shadow, { normalBias: texel * 1.5, radius: env.shadowSoftness });
};

interface Sky {
  readonly mesh: SkyMesh;
  readonly glow: ReturnType<typeof withNightGlow>;
}

const skyOf = (): Sky => {
  const mesh = new SkyMesh();
  mesh.scale.setScalar(SKY_SIZE);
  mesh.mieDirectionalG.value = 0.8;
  mesh.material.fog = false;
  return { mesh, glow: withNightGlow(mesh) };
};

const paintSky = ({ mesh: sky, glow }: Sky, env: Environment): void => {
  Object.assign(glow, { value: env.skyGlow });
  sky.sunPosition.value.copy(new Vector3(...toScene(env.skySun)).normalize());
  Object.assign(sky.rayleigh, { value: env.rayleigh });
  Object.assign(sky.mieCoefficient, { value: env.mie });
  Object.assign(sky.cloudCoverage, { value: env.cloudCoverage });
  Object.assign(sky.cloudDensity, { value: env.cloudDensity });
};

const groundOf = (bounds: Bounds, materials: MaterialSet): Mesh => {
  const geometry = new CircleGeometry(GROUND_RADIUS, 96);
  geometry.rotateX(-Math.PI / 2);
  // Metres along the ground, as the box projection gives the solids.
  const p = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i), p.getZ(i));
  const ground = new Mesh(geometry, materials.ground(GROUND_RECIPE, GROUND_COLOR));
  // Just under the lowest solid, so a terrain or floor at the same height wins.
  ground.position.set(...toScene(vec3(0, 0, bounds.min.z - 30)));
  ground.receiveShadow = true;
  return ground;
};

export interface RealisticStage {
  readonly scene: Scene;
  /** A stage with a light of its own (the maquette's studio) keeps its exposure. */
  readonly exposure?: number;
  /** Puts the environment on the scene; `sky` also makes the sky's light again (slower). */
  readonly apply: (env: Environment, sky: boolean) => void;
  readonly dispose: () => void;
}

interface StageParts {
  readonly renderer: WebGPURenderer;
  readonly scene: Scene;
  readonly sky: Sky;
  readonly light: DirectionalLight;
  readonly bounds: Bounds;
  readonly materials: MaterialSet;
}

const relight = (
  parts: StageParts,
  pmrem: PMREMGenerator,
  previous: { dispose: () => void },
  env: Environment,
) => {
  const daylight = daylightFor(env);
  const skyScene = new Scene().add(parts.sky.mesh);
  const target =
    daylight === undefined
      ? pmrem.fromScene(skyScene, 0, 1, SKY_SIZE * 2)
      : pmrem.fromEquirectangular(daylight);
  parts.scene.add(parts.sky.mesh);
  Object.assign(parts.scene, { environment: target.texture });
  previous.dispose();
  return target;
};

const applied = (parts: StageParts, env: Environment): void => {
  placeLight(parts.light, env, parts.bounds);
  paintSky(parts.sky, env);
  Object.assign(parts.scene, {
    environmentIntensity: env.skyLight,
    fog: new Fog(new Color().setRGB(...env.fogColor), env.fogNear, env.fogFar),
  });
  parts.materials.weather(env.wetness, env.night);
  WIND.value = env.wind;
  const [d, c, k] = [env.lightDirection, env.lightColor, env.lightIntensity];
  setFoliageSun([d.x, d.z, -d.y], [c[0] * k, c[1] * k, c[2] * k]);
};

/** The sky, the environment, the light and the ground around `content`. */
export const realisticStage = (
  renderer: WebGPURenderer,
  content: Object3D,
  bounds: Bounds,
  request: {
    readonly materials: MaterialSet;
    readonly environment: Environment;
    readonly shadowMap: number;
  },
): RealisticStage => {
  const scene = new Scene();
  const parts: StageParts = {
    renderer,
    scene,
    sky: skyOf(),
    light: lightOf(request.shadowMap),
    bounds,
    materials: request.materials,
  };
  const pmrem = new PMREMGenerator(renderer);
  let environment: { dispose: () => void } = { dispose: () => undefined };
  const ground = groundOf(bounds, request.materials);
  scene.add(parts.light, parts.light.target, ground, content);
  const apply = (env: Environment, sky: boolean): void => {
    applied(parts, env);
    if (sky) environment = relight(parts, pmrem, environment, env);
  };
  apply(request.environment, true);
  return {
    scene,
    apply,
    dispose: () => {
      environment.dispose();
      pmrem.dispose();
      parts.sky.mesh.geometry.dispose();
      parts.sky.mesh.material.dispose();
      parts.light.dispose();
      ground.geometry.dispose();
    },
  };
};
