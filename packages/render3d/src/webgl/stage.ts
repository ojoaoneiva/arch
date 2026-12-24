/// <reference lib="dom" />
/**
 * The fixed parts of the 3D view: the WebGL renderer, the scene with its soft light and sun,
 * both cameras (Z up, like the model) and the orbit controls. Mouse as doc 08 sets it (M5B.18):
 * the wheel zooms towards the cursor, the middle button drags the model, Shift + middle (or
 * the left button) orbits, the right button drags too.
 */
import {
  MOUSE,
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
import { createEdgePass, type EdgePass } from "./edge-pass.ts";

export const FOV = 45;

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly perspective: PerspectiveCamera;
  readonly ortho: OrthographicCamera;
  readonly sun: DirectionalLight;
  /** The soft light of the sky and the ground, and an even fill (set by the style). */
  readonly hemisphere: HemisphereLight;
  readonly ambient: AmbientLight;
  /** Follows the camera (the grey style's tone per face direction, M5C.5). */
  readonly key: DirectionalLight;
  readonly controls: OrbitControls;
  /** Draws the shaded styles with their edges (M5C.4). */
  readonly edges: EdgePass;
}

const sunLight = (): DirectionalLight => {
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  return sun;
};

export const createStage = (canvas: HTMLCanvasElement): Stage => {
  // The stencil buffer fills the cut faces of the cut plane (M5C.6).
  const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0xf3f4f3);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const perspective = new PerspectiveCamera(FOV, 1, 10, 1e7);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, -1e7, 1e7);
  for (const camera of [perspective, ortho]) camera.up.set(0, 0, 1);
  const sun = sunLight();
  const hemisphere = new HemisphereLight(0xffffff, 0xd8d6cf, 1.4);
  const ambient = new AmbientLight(0xffffff, 0.3);
  const key = new DirectionalLight(0xffffff, 0);
  scene.add(hemisphere, ambient, sun, sun.target, key, key.target);
  const controls = new OrbitControls(perspective, canvas);
  // OrbitControls turns a pan into an orbit while Shift is held.
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
  controls.zoomToCursor = true;
  const edges = createEdgePass(renderer, scene);
  const lights = { hemisphere, ambient, key };
  return { renderer, scene, perspective, ortho, sun, ...lights, controls, edges };
};
