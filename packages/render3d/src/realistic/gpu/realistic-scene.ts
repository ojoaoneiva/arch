/// <reference lib="dom" />
/**
 * The scene of the realistic render (M5C.16, ADR-059), in metres with Y up
 * (realistic-geometry.ts):
 *
 * - a physical sky (three.js SkyMesh): the colour of the air from the sun's height, Rayleigh
 *   scattering (blue overhead, pale at the horizon), Mie scattering (the glow around the sun)
 *   and soft clouds;
 * - the same sky blurred into an environment map (PMREM: one copy per roughness level), which
 *   lights every surface from all around and is what glass and satin floors reflect;
 * - the sun: a directional light along the study's sun, warmer when low, with a large soft
 *   shadow map fitted to the model (sun-light.ts);
 * - a lawn around the model to the horizon, fading into a light haze (fog), so the building
 *   never floats.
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
import { vec3, type Vec3 } from "@grafita/core";
import type { Bounds } from "../../scene/camera-math.ts";
import { sphereOf } from "../../scene/camera-math.ts";
import { sunSetup } from "../../scene/sun-light.ts";
import { METRES_PER_MM, toScene } from "../realistic-geometry.ts";
import { GROUND_COLOR, GROUND_RECIPE } from "../surface-recipes.ts";
import type { MaterialSet } from "./realistic-materials.ts";

/** A morning sun from the south-east, when the view has none or it is below the horizon. */
const DEFAULT_SUN: Vec3 = { x: -0.5, y: -0.62, z: 0.6 };
const SHADOW_SIZE = 4096;
const SKY_SIZE = 3000;
const GROUND_RADIUS = 700;
const HAZE = new Color(0xd3dde6);

const sunOf = (sun: Vec3 | undefined): Vec3 =>
  sun === undefined || sun.z < 0.08 ? DEFAULT_SUN : sun;

/** Warm and a little weaker near the horizon, white and strong high up. */
const sunLight = (sun: Vec3): DirectionalLight => {
  const height = Math.min(1, Math.asin(Math.min(1, sun.z)) / (Math.PI / 4));
  const color = new Color(0xffb46e).lerp(new Color(0xfff3e2), height);
  return new DirectionalLight(color, 3.5 + 2 * height);
};

const shadowed = (sun: Vec3, bounds: Bounds): DirectionalLight => {
  const light = sunLight(sun);
  const setup = sunSetup(sun, sphereOf(bounds));
  light.position.set(...toScene(setup.position));
  light.target.position.set(...toScene(setup.target));
  light.castShadow = true;
  const half = setup.halfSize * METRES_PER_MM;
  const box = light.shadow.camera;
  Object.assign(box, { left: -half, right: half, top: half, bottom: -half, near: 0.1 });
  box.far = setup.far * METRES_PER_MM;
  box.updateProjectionMatrix();
  light.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  light.shadow.bias = -0.0003;
  light.shadow.normalBias = ((setup.halfSize * 2 * METRES_PER_MM) / SHADOW_SIZE) * 1.5;
  light.shadow.radius = 3;
  return light;
};

const skyOf = (sun: Vec3): SkyMesh => {
  const sky = new SkyMesh();
  sky.scale.setScalar(SKY_SIZE);
  sky.sunPosition.value.copy(new Vector3(...toScene(sun)).normalize());
  sky.rayleigh.value = 1.6;
  sky.mieCoefficient.value = 0.004;
  sky.mieDirectionalG.value = 0.8;
  sky.cloudCoverage.value = 0.32;
  sky.cloudDensity.value = 0.45;
  sky.material.fog = false;
  return sky;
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
  readonly dispose: () => void;
}

/** The sky, the environment, the sun and the ground around `content`. */
export const realisticStage = (
  renderer: WebGPURenderer,
  content: Object3D,
  bounds: Bounds,
  request: { readonly sun: Vec3 | undefined; readonly materials: MaterialSet },
): RealisticStage => {
  const sun = sunOf(request.sun);
  const sky = skyOf(sun);
  const pmrem = new PMREMGenerator(renderer);
  const skyScene = new Scene().add(sky);
  const environment = pmrem.fromScene(skyScene, 0, 1, SKY_SIZE * 2);
  const scene = new Scene();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.4;
  scene.fog = new Fog(HAZE, 250, GROUND_RADIUS * 1.4);
  const light = shadowed(sun, bounds);
  scene.add(sky, light, light.target, groundOf(bounds, request.materials), content);
  return {
    scene,
    dispose: () => {
      environment.dispose();
      pmrem.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      light.dispose();
    },
  };
};
