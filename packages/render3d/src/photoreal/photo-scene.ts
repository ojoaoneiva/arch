/// <reference lib="dom" />
/**
 * The scene of the photorealistic render (M5C.7, ADR-056, M11.17): what the live realistic view
 * shows (its solids with their materials, the library's models, the grass, the ground, the
 * lamps) in the terms of a path tracer: physical glass and water, the sky as a picture all
 * around, and the sun. Built once per render and thrown away after it.
 *
 * Path tracing follows the light: rays leave the camera, bounce on the surfaces by their
 * roughness and reach a lamp, the sky or the sun. A cut plane cannot clip rays, so the solids
 * are cut before (cut-solids.ts) and the models on the removed side left out.
 */
import {
  Color,
  DataTexture,
  DirectionalLight,
  EquirectangularReflectionMapping,
  FloatType,
  LinearFilter,
  type Material,
  Mesh,
  type Object3D,
  RepeatWrapping,
  Scene,
  type Texture,
} from "three";
import type { LightPlacement, Solid } from "@grafita/views";
import type { Environment } from "../environment/environment.ts";
import { plainLights } from "../realistic/gpu/artificial-lights.ts";
import { daylightFor } from "../realistic/gpu/daylight.ts";
import { toScene } from "../realistic/realistic-geometry.ts";
import { letsLightThrough, photoMaterial } from "./photo-materials.ts";
import { skyPicture } from "./photo-sky.ts";

const SKY_WIDTH = 512;

const skyTexture = (env: Environment): DataTexture => {
  const texture = new DataTexture(skyPicture(env, SKY_WIDTH), SKY_WIDTH, SKY_WIDTH / 2);
  return Object.assign(texture, {
    type: FloatType,
    mapping: EquirectangularReflectionMapping,
    wrapS: RepeatWrapping,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    needsUpdate: true,
  });
};

const sunOf = (env: Environment): DirectionalLight => {
  const light = new DirectionalLight(new Color().setRGB(...env.lightColor), env.lightIntensity);
  light.position.set(...toScene(env.lightDirection));
  return light;
};

export interface PhotoContent {
  /** The live view's content (realistic-content.ts); its materials are replaced. */
  readonly root: Object3D;
  readonly environment: Environment;
  readonly luminaires: readonly LightPlacement[];
  readonly lampPower: number;
}

export interface PhotoScene {
  readonly scene: Scene;
  readonly dispose: () => void;
}

/** Gives every mesh its material for the tracer; returns the materials made. */
const repaint = (root: Object3D, night: number): readonly Material[] => {
  const made = new Map<Material, Material>();
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const mesh = o as Mesh;
    const solid = mesh.userData["solid"] as Solid | undefined;
    const drawn = mesh.material as Material;
    const material = made.get(drawn) ?? photoMaterial(solid, drawn, night);
    made.set(drawn, material);
    Object.assign(mesh, { material, visibleToShadowRays: !letsLightThrough(solid) });
  });
  return [...made.values()];
};

/** The scene to trace. */
export const photoScene = (content: PhotoContent): PhotoScene => {
  const { root, environment, luminaires, lampPower } = content;
  const scene = new Scene();
  const materials = repaint(root, environment.night);
  const own = daylightFor(environment) === undefined ? skyTexture(environment) : undefined;
  const sky: Texture | undefined = own ?? daylightFor(environment);
  Object.assign(scene, {
    environment: sky,
    background: sky,
    environmentIntensity: environment.skyLight,
  });
  const lamps = plainLights(luminaires, { night: environment.night, power: lampPower });
  const sun = sunOf(environment);
  scene.add(root, lamps, sun, sun.target);
  scene.updateMatrixWorld(true);
  return {
    scene,
    dispose: () => {
      for (const material of materials) material.dispose();
      own?.dispose();
    },
  };
};
