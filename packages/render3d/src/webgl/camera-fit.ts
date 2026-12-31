/// <reference lib="dom" />
/** Fitting the cameras and the sun to the model (M2.7, M5B.6). */
import type { OrthographicCamera, PerspectiveCamera } from "three";
import type { Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { depthRange, fitDistance, type Sphere } from "../scene/camera-math.ts";
import { sunSetup } from "../scene/sun-light.ts";
import { FOV, type Stage } from "./stage.ts";

export type Projection = "perspective" | "orthographic";

/** What the view frames: the block being edited when there is one, else everything. */
export const framedSolids = (solids: readonly Solid[]): readonly Solid[] => {
  const open = solids.filter((s) => s.faded !== true);
  return open.length === 0 ? solids : open;
};

/** What the fitting reads of the view's state. */
export interface Framing {
  camera: PerspectiveCamera | OrthographicCamera;
  sphere: Sphere;
  width: number;
  height: number;
}

/**
 * The axonometric box. Its depth range follows the model (M5B.6): a fixed ±10 km range left
 * about one millimetre of depth precision, so faces a millimetre apart flickered.
 */
export const fitOrtho = (stage: Stage, state: Framing): void => {
  const aspect = state.width / state.height;
  const half = state.sphere.radius * 1.1;
  const depth = state.sphere.radius * 20;
  Object.assign(stage.ortho, {
    left: -half * aspect,
    right: half * aspect,
    top: half,
    bottom: -half,
    near: -depth,
    far: depth,
  });
  stage.ortho.updateProjectionMatrix();
};

/**
 * Near and far planes of the perspective camera from its distance to the orbit target (M5B.6).
 * A depth buffer is precise near the near plane and coarse far from it (precision falls with
 * distance squared over near). With a fixed 1 cm near plane a wall 20 m away had about a
 * millimetre of precision, so faces close together flickered; a near plane at 1/100 of the
 * distance keeps far faces apart while still letting the camera come close to a wall.
 */
export const fitDepth = (stage: Stage, state: Framing): void => {
  if (state.camera !== stage.perspective) return;
  const distance = stage.perspective.position.distanceTo(stage.controls.target);
  const range = depthRange(distance, state.sphere.radius);
  if (range.near === stage.perspective.near && range.far === stage.perspective.far) return;
  Object.assign(stage.perspective, range);
  stage.perspective.updateProjectionMatrix();
};

/** The angle of view: a small one is a long lens, which keeps verticals almost parallel. */
export const setLens = ({ perspective }: Stage, lens: number = FOV): void => {
  if (perspective.fov === lens) return;
  Object.assign(perspective, { fov: lens });
  perspective.updateProjectionMatrix();
};

export const look = (stage: Stage, state: Framing, direction: Vec3): void => {
  const { center } = state.sphere;
  const distance =
    fitDistance(state.sphere, stage.perspective.fov, state.width / state.height) * 1.05;
  state.camera.position.set(
    center.x + direction.x * distance,
    center.y + direction.y * distance,
    center.z + direction.z * distance,
  );
  stage.controls.target.set(center.x, center.y, center.z);
  fitOrtho(stage, state);
  stage.controls.update();
};

export const placeSun = (stage: Stage, state: Framing, direction: Vec3 | undefined): void => {
  const { sun } = stage;
  if (direction === undefined) {
    sun.visible = false;
    return;
  }
  const setup = sunSetup(direction, state.sphere);
  sun.visible = setup.visible;
  sun.position.set(setup.position.x, setup.position.y, setup.position.z);
  sun.target.position.set(setup.target.x, setup.target.y, setup.target.z);
  const h = setup.halfSize;
  Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, far: setup.far });
  Object.assign(sun.shadow, { bias: setup.bias, normalBias: setup.normalBias });
  sun.shadow.camera.updateProjectionMatrix();
};

/** The camera for `projection`, placed where the current one is. */
export const cameraFor = (
  stage: Stage,
  state: Framing,
  projection: Projection,
): Framing["camera"] => {
  const next = projection === "perspective" ? stage.perspective : stage.ortho;
  if (next !== state.camera) next.position.copy(state.camera.position);
  return next;
};
