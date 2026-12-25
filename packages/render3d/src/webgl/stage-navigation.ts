/// <reference lib="dom" />
/**
 * The working viewport's camera as the navigator sees it (M7.2): poses in model millimetres
 * (the stage is already Z up in millimetres, so nothing converts), the orbit controls switched
 * off while walking, and the view cube or framing gliding instead of jumping.
 */
import type { Vec3 } from "@grafita/core";
import type { Pose } from "../navigation/camera-tween.ts";
import type { Framing } from "./camera-fit.ts";
import { createNavigator, type NavigationState, type Navigator } from "./navigator.ts";
import type { Stage } from "./stage.ts";

export const poseOf = (stage: Stage, state: Framing): Pose => {
  const { x, y, z } = state.camera.position;
  const t = stage.controls.target;
  return { eye: { x, y, z }, target: { x: t.x, y: t.y, z: t.z } };
};

export const setPose = (stage: Stage, state: Framing, { eye, target }: Pose): void => {
  state.camera.position.set(eye.x, eye.y, eye.z);
  stage.controls.target.set(target.x, target.y, target.z);
  state.camera.lookAt(target.x, target.y, target.z);
  stage.controls.update();
};

export const viewDirection = (stage: Stage, state: Framing): Vec3 => {
  const d = state.camera.position.clone().sub(stage.controls.target).normalize();
  return { x: d.x, y: d.y, z: d.z };
};

/** The orbit controls draw on every camera change, so the navigator itself draws nothing. */
export const stageNavigator = (
  stage: Stage,
  state: Framing,
  onNavigation?: (state: NavigationState) => void,
): Navigator =>
  createNavigator(
    {
      canvas: stage.renderer.domElement,
      pose: () => poseOf(stage, state),
      setPose: (pose) => {
        setPose(stage, state, pose);
      },
      orbit: (on) => {
        Object.assign(stage.controls, { enabled: on });
      },
      draw: () => undefined,
    },
    onNavigation,
  );

/** Runs `change` (which moves the camera at once), then glides there from where it was. */
export const gliding = (
  stage: Stage,
  state: Framing,
  navigator: Navigator,
  change: () => void,
): void => {
  const from = poseOf(stage, state);
  change();
  const to = poseOf(stage, state);
  setPose(stage, state, from);
  navigator.glide(to);
};
