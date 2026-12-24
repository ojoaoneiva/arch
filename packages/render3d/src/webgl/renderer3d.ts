/// <reference lib="dom" />
/**
 * The 3D view (M2.7): Three.js glue around derived solids. Perspective or axonometric
 * (orthographic) projection, porcelain, shaded or wireframe style, a sun with shadows, standard
 * views and picking. The camera is interface state, never model data (rule 1); saved views come
 * with M3.
 */
import { Group, type OrthographicCamera, type PerspectiveCamera } from "three";
import type { ElementId, Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import {
  boundsOf,
  depthRange,
  fitDistance,
  presetDirection,
  sphereOf,
  type Sphere,
  type ViewPreset,
} from "../scene/camera-math.ts";
import { buildSceneObjects, disposeSceneObjects } from "../scene/scene-objects.ts";
import { cubeMatrix } from "../scene/cube-turn.ts";
import { sunSetup } from "../scene/sun-light.ts";
import { styleLook, type Style3d } from "../scene/styles.ts";
import { applyLook, placeKey, sunFor } from "./style-stage.ts";
import { applySelection } from "../scene/selection-look.ts";
import { pickAt, photoOf } from "./pick.ts";
import { createStage, FOV, type Stage } from "./stage.ts";

export type Projection = "perspective" | "orthographic";

export interface View3dOptions {
  readonly style: Style3d;
  readonly projection: Projection;
  /** Unit vector towards the sun; undefined for no sun (soft light only). */
  readonly sun: Vec3 | undefined;
  readonly north: number;
}

export interface Renderer3d {
  /** Keep the same `solids` array while unchanged: the scene is rebuilt only when it changes. */
  readonly update: (solids: readonly Solid[], options: View3dOptions) => void;
  readonly resize: (width: number, height: number) => void;
  readonly showPreset: (preset: ViewPreset) => void;
  /** Frames the whole model from where the camera looks now (zoom extents). */
  readonly frame: () => void;
  readonly pick: (x: number, y: number) => ElementId | undefined;
  /** Tints the selected elements (M5C.3); kept across rebuilds of the scene. */
  readonly select: (ids: ReadonlySet<ElementId>) => void;
  /** The view as PNG bytes, drawn again first (the drawing buffer is not kept between frames). */
  readonly photo: () => Uint8Array;
  /** Where the camera stands and looks (M5B.3), to save the view. */
  readonly camera: () => CameraPose;
  /** Puts the camera back where a saved view had it; the model is no longer framed over it. */
  readonly setCamera: (pose: CameraPose) => void;
  readonly dispose: () => void;
}

export interface CameraPose {
  readonly eye: Vec3;
  readonly target: Vec3;
}

interface State {
  camera: PerspectiveCamera | OrthographicCamera;
  objects: Group;
  solids: readonly Solid[] | undefined;
  style: Style3d | undefined;
  sphere: Sphere;
  north: number;
  width: number;
  height: number;
  framed: boolean;
  selection: ReadonlySet<ElementId>;
}

/**
 * The axonometric box. Its depth range follows the model (M5B.6): a fixed ±10 km range left
 * about one millimetre of depth precision, so faces a millimetre apart flickered.
 */
const fitOrtho = (stage: Stage, state: State): void => {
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
const fitDepth = (stage: Stage, state: State): void => {
  if (state.camera !== stage.perspective) return;
  const distance = stage.perspective.position.distanceTo(stage.controls.target);
  const range = depthRange(distance, state.sphere.radius);
  if (range.near === stage.perspective.near && range.far === stage.perspective.far) return;
  Object.assign(stage.perspective, range);
  stage.perspective.updateProjectionMatrix();
};

const look = (stage: Stage, state: State, direction: Vec3): void => {
  const { center } = state.sphere;
  const distance = fitDistance(state.sphere, FOV, state.width / state.height) * 1.05;
  state.camera.position.set(
    center.x + direction.x * distance,
    center.y + direction.y * distance,
    center.z + direction.z * distance,
  );
  stage.controls.target.set(center.x, center.y, center.z);
  fitOrtho(stage, state);
  stage.controls.update();
};

const placeSun = (stage: Stage, state: State, direction: Vec3 | undefined): void => {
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
const cameraFor = (stage: Stage, state: State, projection: Projection): State["camera"] => {
  const next = projection === "perspective" ? stage.perspective : stage.ortho;
  if (next !== state.camera) next.position.copy(state.camera.position);
  return next;
};

/** New scene objects when the solids or the style changed. */
const rebuilt = (state: State, solids: readonly Solid[], style: Style3d): Group | undefined =>
  solids === state.solids && style === state.style ? undefined : buildSceneObjects(solids, style);

const resizeTo = (stage: Stage, state: State, width: number, height: number): void => {
  Object.assign(state, { width: Math.max(1, width), height: Math.max(1, height) });
  stage.renderer.setPixelRatio(globalThis.devicePixelRatio);
  stage.renderer.setSize(state.width, state.height, false);
  const ratio = stage.renderer.getPixelRatio();
  stage.edges.resize(Math.round(state.width * ratio), Math.round(state.height * ratio));
  Object.assign(stage.perspective, { aspect: state.width / state.height });
  stage.perspective.updateProjectionMatrix();
  fitOrtho(stage, state);
};

const initialState = (stage: Stage): State => ({
  camera: stage.perspective,
  objects: new Group(),
  solids: undefined,
  style: undefined,
  sphere: sphereOf(undefined),
  north: 0,
  width: 1,
  height: 1,
  framed: false,
  selection: new Set(),
});

interface Built {
  readonly objects: Group;
  readonly solids: readonly Solid[];
  readonly style: Style3d;
}

const replace = (stage: Stage, state: State, built: Built): void => {
  stage.scene.remove(state.objects);
  disposeSceneObjects(state.objects);
  applySelection(built.objects, state.selection);
  stage.scene.add(built.objects);
  Object.assign(state, { ...built, sphere: sphereOf(boundsOf(built.solids)) });
};

const project = (stage: Stage, state: State, projection: Projection): void => {
  const camera = cameraFor(stage, state, projection);
  if (camera === state.camera) return;
  Object.assign(state, { camera });
  Object.assign(stage.controls, { object: camera });
  fitOrtho(stage, state);
  stage.controls.update();
};

/** The first model with solids is framed from the iso corner; whether it is framed now. */
const framedOnce = (stage: Stage, state: State, solids: number): boolean => {
  if (state.framed || solids === 0) return state.framed;
  look(stage, state, presetDirection("iso", state.north));
  return true;
};

const viewDirection = (stage: Stage, state: State): Vec3 => {
  const d = state.camera.position.clone().sub(stage.controls.target).normalize();
  return { x: d.x, y: d.y, z: d.z };
};

const disposeAll = (stage: Stage, state: State): void => {
  stage.controls.dispose();
  stage.edges.dispose();
  disposeSceneObjects(state.objects);
  stage.renderer.dispose();
};

const poseOf = (stage: Stage, state: State): CameraPose => {
  const { x, y, z } = state.camera.position;
  const t = stage.controls.target;
  return { eye: { x, y, z }, target: { x: t.x, y: t.y, z: t.z } };
};

/** Puts the camera where a saved view stood; the caller marks the model framed, so the next
 * update does not frame it again. */
const setPose = (stage: Stage, state: State, { eye, target }: CameraPose): void => {
  state.camera.position.set(eye.x, eye.y, eye.z);
  stage.controls.target.set(target.x, target.y, target.z);
  stage.controls.update();
};

const updateScene = (
  stage: Stage,
  state: State,
  solids: readonly Solid[],
  options: View3dOptions,
): void => {
  const objects = rebuilt(state, solids, options.style);
  if (objects !== undefined) {
    if (options.style !== state.style) applyLook(stage, styleLook(options.style));
    replace(stage, state, { objects, solids, style: options.style });
  }
  Object.assign(state, { north: options.north });
  project(stage, state, options.projection);
  const sun = sunFor(styleLook(options.style), options.sun);
  placeSun(stage, state, options.style === "wireframe" ? undefined : sun);
  Object.assign(state, { framed: framedOnce(stage, state, solids.length) });
};

const drawFrame = (stage: Stage, state: State, onTurn: CubeTurnListener | undefined): void => {
  fitDepth(stage, state);
  placeKey(stage, state.camera);
  const edges = state.style === undefined ? undefined : styleLook(state.style).edges;
  if (edges === undefined) stage.renderer.render(stage.scene, state.camera);
  else stage.edges.render(state.objects, state.camera, edges);
  onTurn?.(cubeMatrix(state.camera.position, stage.controls.target, state.north));
};

/** Called after every frame with the view cube's CSS matrix (M5B.19), see cubeMatrix. */
export type CubeTurnListener = (matrix: readonly number[]) => void;

export const createRenderer3d = (
  canvas: HTMLCanvasElement,
  onTurn?: CubeTurnListener,
): Renderer3d => {
  const stage = createStage(canvas);
  const state = initialState(stage);
  const draw = (): void => {
    drawFrame(stage, state, onTurn);
  };
  stage.controls.addEventListener("change", draw);
  return {
    update: (solids, options) => {
      updateScene(stage, state, solids, options);
      draw();
    },
    resize: (width, height) => {
      resizeTo(stage, state, width, height);
      draw();
    },
    showPreset: (preset) => {
      look(stage, state, presetDirection(preset, state.north));
      draw();
    },
    frame: () => {
      look(stage, state, viewDirection(stage, state));
      draw();
    },
    pick: (x, y) => pickAt(state, x, y),
    select: (ids) => {
      state.selection = ids;
      applySelection(state.objects, ids);
      draw();
    },
    photo: () => {
      draw();
      return photoOf(stage);
    },
    camera: () => poseOf(stage, state),
    setCamera: (pose) => {
      state.framed = true;
      setPose(stage, state, pose);
      draw();
    },
    dispose: () => {
      disposeAll(stage, state);
    },
  };
};
