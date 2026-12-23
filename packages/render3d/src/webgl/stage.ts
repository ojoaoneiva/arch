/// <reference lib="dom" />
/**
 * The fixed parts of the 3D view: the WebGL renderer, the scene with its soft light and sun,
 * both cameras (Z up, like the model) and the orbit controls (left turns, right pans, wheel
 * zooms).
 */
import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SHADOW_MAP_SIZE } from "../scene/sun-light.ts";

export const FOV = 45;

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly perspective: PerspectiveCamera;
  readonly ortho: OrthographicCamera;
  readonly sun: DirectionalLight;
  readonly controls: OrbitControls;
}

const sunLight = (): DirectionalLight => {
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  return sun;
};

export const createStage = (canvas: HTMLCanvasElement): Stage => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(0xf3f4f3);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const perspective = new PerspectiveCamera(FOV, 1, 10, 1e7);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, -1e7, 1e7);
  for (const camera of [perspective, ortho]) camera.up.set(0, 0, 1);
  const sun = sunLight();
  scene.add(new HemisphereLight(0xffffff, 0xd8d6cf, 1.4), new AmbientLight(0xffffff, 0.3));
  scene.add(sun, sun.target);
  const controls = new OrbitControls(perspective, canvas);
  return { renderer, scene, perspective, ortho, sun, controls };
};
