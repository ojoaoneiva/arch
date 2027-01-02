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
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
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
import { groundDisc, type GroundPlan } from "../ground-plan.ts";
import type { MaterialSet } from "./realistic-materials.ts";
import { withEvening, type EveningSky } from "./night-sky.ts";
import { WIND } from "./wind.ts";
import { setFoliageSun } from "./foliage-light.ts";
import { daylightFor } from "./daylight.ts";

const SKY_SIZE = 3000;
const GROUND_RADIUS = 700;

const lightOf = (shadowMap: number): DirectionalLight => {
  const light = new DirectionalLight(0xffffff, 1);
  light.castShadow = true;
  light.shadow.mapSize.set(shadowMap, shadowMap);
  // Nothing moves but the sun and what the wind sways: a shadow is drawn when asked for.
  Object.assign(light.shadow, { bias: -0.0003, autoUpdate: false, needsUpdate: true });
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
  Object.assign(light.shadow, {
    normalBias: texel * 1.5,
    radius: env.shadowSoftness,
    needsUpdate: true,
  });
};

interface Sky {
  readonly mesh: SkyMesh;
  readonly evening: EveningSky;
}

const skyOf = (): Sky => {
  const mesh = new SkyMesh();
  mesh.scale.setScalar(SKY_SIZE);
  mesh.mieDirectionalG.value = 0.8;
  mesh.material.fog = false;
  return { mesh, evening: withEvening(mesh) };
};

const paintSky = ({ mesh: sky, evening }: Sky, env: Environment): void => {
  Object.assign(evening.glow, { value: env.skyGlow });
  Object.assign(evening.dusk, { value: env.dusk });
  sky.sunPosition.value.copy(new Vector3(...toScene(env.skySun)).normalize());
  Object.assign(sky.rayleigh, { value: env.rayleigh });
  Object.assign(sky.mieCoefficient, { value: env.mie });
  Object.assign(sky.cloudCoverage, { value: env.cloudCoverage });
  Object.assign(sky.cloudDensity, { value: env.cloudDensity });
};

export const groundOf = (ground: GroundPlan, materials: MaterialSet): Mesh => {
  const { points, triangles } = groundDisc(GROUND_RADIUS / METRES_PER_MM, ground.openings);
  const geometry = new BufferGeometry();
  const at = points.map((p) => toScene(vec3(p.x, p.y, 0)));
  geometry.setAttribute("position", new Float32BufferAttribute(at.flat(), 3));
  geometry.setAttribute(
    "normal",
    new Float32BufferAttribute(
      at.flatMap(() => [0, 1, 0]),
      3,
    ),
  );
  // Metres along the ground, as the box projection gives the solids.
  geometry.setAttribute(
    "uv",
    new Float32BufferAttribute(
      at.flatMap(([x, , z]) => [x, z]),
      2,
    ),
  );
  geometry.setIndex([...triangles]);
  const mesh = new Mesh(geometry, materials.ground(GROUND_RECIPE, GROUND_COLOR));
  mesh.position.set(...toScene(vec3(0, 0, ground.height)));
  mesh.receiveShadow = true;
  return mesh;
};

export interface RealisticStage {
  readonly scene: Scene;
  /** A stage with a light of its own (the maquette's studio) keeps its exposure. */
  readonly exposure?: number;
  /** Puts the environment on the scene; `sky` also makes the sky's light again (slower). */
  readonly apply: (env: Environment, sky: boolean) => void;
  /** What casts shadows changed: the sun's are drawn again, once (they are kept otherwise). */
  readonly reshadow: () => void;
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
    readonly ground: GroundPlan;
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
  const ground = groundOf(request.ground, request.materials);
  scene.add(parts.light, parts.light.target, ground, content);
  const apply = (env: Environment, sky: boolean): void => {
    applied(parts, env);
    if (sky) environment = relight(parts, pmrem, environment, env);
  };
  apply(request.environment, true);
  return {
    scene,
    apply,
    reshadow: () => {
      Object.assign(parts.light.shadow, { needsUpdate: true });
    },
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
