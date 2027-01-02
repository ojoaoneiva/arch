/// <reference lib="dom" />
/**
 * The studio around the paper maquette (M10.16, docs/14 section 13.4): a black room with a black
 * table, one large soft light high on the right and almost nothing from the other side. The
 * light is made twice: a directional one casts the blurred shadow, and a bright panel blurred
 * into an environment map wraps softly around the volumes and shines on the acrylic. The view's
 * sun and weather do not reach it.
 */
import {
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Scene,
  type Object3D,
} from "three";
import { PMREMGenerator, type WebGPURenderer } from "three/webgpu";
import { vec3 } from "@grafita/core";
import { sphereOf, type Bounds } from "../../scene/camera-math.ts";
import { sunSetup } from "../../scene/sun-light.ts";
import { METRES_PER_MM, toScene } from "../../realistic/realistic-geometry.ts";
import type { MaterialSet } from "../../realistic/gpu/realistic-materials.ts";
import type { RealisticStage } from "../../realistic/gpu/realistic-scene.ts";
import { GROUND_RECIPE } from "../../realistic/surface-recipes.ts";

const BACKGROUND = 0x060606;
const TABLE = 0x040504;
const TABLE_RADIUS = 700;
/** From the maquette towards the lamp: high, on the right and a little to the front. */
const LAMP = { x: 0.58, y: -0.3, z: 0.76 };
const KEY = 2.15;

const keyLight = (bounds: Bounds, shadowMap: number): DirectionalLight => {
  const light = new DirectionalLight(0xfffcf8, KEY);
  const setup = sunSetup(LAMP, sphereOf(bounds));
  const half = setup.halfSize * METRES_PER_MM;
  light.castShadow = true;
  light.position.set(...toScene(setup.position));
  light.target.position.set(...toScene(setup.target));
  light.shadow.mapSize.set(shadowMap, shadowMap);
  Object.assign(light.shadow, {
    bias: -0.0003,
    normalBias: ((half * 2) / shadowMap) * 1.5,
    radius: 6,
  });
  Object.assign(light.shadow.camera, {
    left: -half,
    right: half,
    top: half,
    bottom: -half,
    near: 0.1,
    far: setup.far * METRES_PER_MM,
  });
  light.shadow.camera.updateProjectionMatrix();
  return light;
};

/** What the room reflects: the lit panel on the right, dimly the rest. */
const room = (): { readonly scene: Scene; readonly dispose: () => void } => {
  const scene = new Scene();
  scene.background = new Color(0.16, 0.16, 0.165);
  const geometry = new PlaneGeometry(9, 9);
  const material = new MeshBasicMaterial({ color: new Color(7, 6.8, 6.4), side: 2 });
  const panel = new Mesh(geometry, material);
  panel.position.set(6, 8, 3);
  panel.lookAt(0, 0, 0);
  scene.add(panel);
  return {
    scene,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
};

const table = (bounds: Bounds, materials: MaterialSet): Mesh => {
  const geometry = new CircleGeometry(TABLE_RADIUS, 64);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geometry, materials.ground(GROUND_RECIPE, TABLE));
  mesh.position.set(...toScene(vec3(0, 0, bounds.min.z - 5)));
  mesh.receiveShadow = true;
  return mesh;
};

export const maquetteStage = (
  renderer: WebGPURenderer,
  content: Object3D,
  bounds: Bounds,
  request: { readonly materials: MaterialSet; readonly shadowMap: number },
): RealisticStage => {
  const scene = new Scene();
  scene.background = new Color(BACKGROUND);
  const light = keyLight(bounds, request.shadowMap);
  const fill = new HemisphereLight(0xffffff, 0x6b6052, 0.35);
  const ground = table(bounds, request.materials);
  const pmrem = new PMREMGenerator(renderer);
  const studio = room();
  const environment = pmrem.fromScene(studio.scene, 0.05);
  Object.assign(scene, { environment: environment.texture, environmentIntensity: 0.55 });
  scene.add(light, light.target, fill, ground, content);
  return {
    scene,
    exposure: 1,
    apply: () => undefined,
    // The studio's light draws its shadow with every picture.
    reshadow: () => undefined,
    dispose: () => {
      environment.dispose();
      pmrem.dispose();
      studio.dispose();
      light.dispose();
      fill.dispose();
      ground.geometry.dispose();
    },
  };
};
