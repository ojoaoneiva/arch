/// <reference lib="dom" />
/**
 * The live view's camera (M7.3): a perspective camera with orbit controls in the realistic
 * scene's axes (metres, Y up), seen by the navigator and the app in model millimetres (Z up).
 * The conversion is the realistic scene's: (x, y, z) mm → (x, z, −y) / 1000, and back.
 */
import { MOUSE, PerspectiveCamera, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { vec3, type Vec3 } from "@grafita/core";
import type { Pose } from "../../navigation/camera-tween.ts";
import { toScene } from "../../realistic/realistic-geometry.ts";
import { FOV } from "../../webgl/stage.ts";

export const fromScene = (v: { x: number; y: number; z: number }): Vec3 =>
  vec3(v.x * 1000, -v.z * 1000, v.y * 1000);

export interface LiveCamera {
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly pose: () => Pose;
  readonly setPose: (pose: Pose) => void;
  /** Near plane from the distance to what the camera orbits (depth precision up close). */
  readonly fitDepth: () => void;
}

export const liveCamera = (canvas: HTMLCanvasElement): LiveCamera => {
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 6000);
  const controls = new OrbitControls(camera, canvas);
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  return {
    camera,
    controls,
    pose: () => ({ eye: fromScene(camera.position), target: fromScene(controls.target) }),
    setPose: ({ eye, target }) => {
      camera.position.set(...toScene(eye));
      controls.target.set(...toScene(target));
      camera.lookAt(new Vector3(...toScene(target)));
      controls.update();
    },
    fitDepth: () => {
      const distance = camera.position.distanceTo(controls.target);
      camera.near = Math.max(0.03, Math.min(1, distance / 300));
      camera.far = 6000;
      camera.updateProjectionMatrix();
    },
  };
};
