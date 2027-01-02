/// <reference lib="dom" />
/**
 * The state of the live realistic view (M7.3) and how it is (re)built: the content, the stage
 * around it (sky, light, ground), the library's models (M8, plants included), the night
 * lamps, the rain and the selection. The building shows first; models arrive as their files
 * load, nearest first (progressive loading).
 *
 * Shaders are compiled ahead (`compileAsync`) before anything is drawn or joins the scene:
 * otherwise the first frame compiles them one by one and the window freezes for seconds.
 */
import { ACESFilmicToneMapping, Group, NeutralToneMapping, type Object3D, type Scene } from "three";
import type { WebGPURenderer } from "three/webgpu";
import type { ElementId } from "@grafita/core";
import type { LibraryPlacement, LightPlacement, Solid } from "@grafita/views";
import { modelSet, type ModelSet } from "../../library/gpu/model-set.ts";
import { clearOverlay } from "../../scene/overlay-objects.ts";
import { METRES_PER_MM, toScene } from "../../realistic/realistic-geometry.ts";
import { environmentOf, type Environment } from "../../environment/environment.ts";
import { boundsOf, type Bounds } from "../../scene/camera-math.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import {
  artificialLights,
  type ArtificialLights,
  type LightLimits,
} from "../../realistic/gpu/artificial-lights.ts";
import { postPipeline, type PostPipeline } from "../../realistic/gpu/post-pipeline.ts";
import { rainOf, type Rain } from "../../realistic/gpu/rain.ts";
import { realisticStage, type RealisticStage } from "../../realistic/gpu/realistic-scene.ts";
import { loadDaylight } from "../../realistic/gpu/daylight.ts";
import {
  FULL_RESOLUTION,
  levelOf,
  type GpuInfo,
  type Quality,
  type QualityLevel,
  type Resolution,
} from "../quality.ts";
import { liveContent, type LiveContent, type LiveLook } from "./live-content.ts";
import type { LiveCamera } from "./live-camera.ts";
import { maquetteStage } from "./maquette-stage.ts";
import { liveClip, type LiveClip } from "./live-clip.ts";
import { liveSelection, type LiveSelection } from "./live-selection.ts";

const NO_LIGHTS: LightLimits = { count: 0, shadows: 0, shadowMap: 512, fuse: 0 };

export interface Blend {
  readonly from: Environment;
  readonly to: Environment;
  readonly start: number;
}

export interface Live {
  renderer: WebGPURenderer | undefined;
  gpu: GpuInfo;
  readonly cam: LiveCamera;
  content: LiveContent | undefined;
  stage: RealisticStage | undefined;
  pipeline: PostPipeline | undefined;
  models: ModelSet | undefined;
  modelRequests: readonly LibraryPlacement[];
  modelAbort: AbortController | undefined;
  lamps: ArtificialLights;
  luminaires: readonly LightPlacement[];
  /** Multiplies every lamp. */
  lampPower: number;
  /** The water stands still, to save the machine (M11.13). */
  stillWater: boolean;
  lastDraw: number;
  readonly rain: Rain;
  readonly selection: LiveSelection;
  readonly clip: LiveClip;
  selected: ReadonlySet<ElementId>;
  /** Hover, previews and grips (M10.6), in model millimetres. */
  readonly overlay: Group;
  solids: readonly Solid[];
  cut: CutPlane | undefined;
  north: number;
  quality: Quality;
  /** The realistic scene, or the paper maquette in its studio (M10.16). */
  look: LiveLook;
  environment: Environment;
  blend: Blend | undefined;
  exposure: number;
  resolution: Resolution;
  /** The camera is moving. */
  moving: boolean;
  lastMove: number;
  lastSky: number;
  lastLamps: number;
  /** A lamp's shadow is on its way in or out. */
  fading: boolean;
  dirty: boolean;
  looping: boolean;
  framed: boolean;
  /** The scene's shaders are compiled, so it may be drawn. */
  ready: boolean;
}

const NOON: Environment = environmentOf({
  sun: { x: -0.5, y: -0.62, z: 0.6 },
  weather: "clear",
  wind: 0,
});

/** The overlay is built in millimetres, Z up; the scene is in metres, Y up (toScene's turn). */
const overlayGroup = (): Group => {
  const group = new Group();
  group.rotation.set(-Math.PI / 2, 0, 0);
  group.scale.setScalar(METRES_PER_MM);
  return group;
};

export const initialLive = (cam: LiveCamera): Live => ({
  renderer: undefined,
  gpu: { webgpu: true, maxTextureSize: 8192, integrated: false },
  cam,
  content: undefined,
  stage: undefined,
  pipeline: undefined,
  models: undefined,
  modelRequests: [],
  modelAbort: undefined,
  lamps: artificialLights([], NO_LIGHTS),
  luminaires: [],
  lampPower: 1,
  stillWater: false,
  lastDraw: 0,
  rain: rainOf(),
  selection: liveSelection(),
  clip: liveClip(),
  selected: new Set(),
  overlay: overlayGroup(),
  solids: [],
  cut: undefined,
  north: 0,
  quality: "auto",
  look: "realistic",
  environment: NOON,
  blend: undefined,
  exposure: 0,
  resolution: FULL_RESOLUTION,
  moving: false,
  lastMove: 0,
  lastSky: 0,
  lastLamps: 0,
  fading: false,
  dirty: true,
  looping: false,
  framed: false,
  ready: false,
});

export const levelNow = (live: Live): QualityLevel => levelOf(live.quality, live.gpu);

const extras = (live: Live, scene: Scene): void => {
  scene.add(live.lamps.root, live.rain.mesh, live.clip.faces, live.overlay);
  live.clip.group.add(live.selection.mesh);
  if (live.models !== undefined) live.clip.group.add(live.models.root);
};

const boundsWithin = (live: Live): Bounds =>
  live.content?.bounds ??
  boundsOf(live.solids) ?? {
    min: { x: -5000, y: -5000, z: 0 },
    max: { x: 5000, y: 5000, z: 3000 },
  };

const dropScene = (live: Live): void => {
  live.pipeline?.dispose();
  live.stage?.dispose();
  live.content?.dispose();
  Object.assign(live, { pipeline: undefined, stage: undefined, content: undefined });
};

const stageOf = (
  live: Live & { readonly renderer: WebGPURenderer; readonly content: LiveContent },
  shadowMap: number,
): RealisticStage => {
  const { renderer, content, environment } = live;
  const { materials } = content;
  const root = live.clip.group.clear().add(content.root);
  const bounds = boundsWithin(live);
  // The studio's whites are exact: the film curve of the open air would grey them.
  Object.assign(renderer, {
    toneMapping: live.look === "maquette" ? NeutralToneMapping : ACESFilmicToneMapping,
  });
  return live.look === "maquette"
    ? maquetteStage(renderer, root, bounds, { materials, shadowMap })
    : realisticStage(renderer, root, bounds, {
        materials,
        environment,
        shadowMap,
        ground: content.ground,
      });
};

/** Builds the content and the stage again (solids, look or quality changed); `onReady` once compiled. */
export const rebuild = (live: Live, onReady: () => void): void => {
  const renderer = live.renderer;
  if (renderer === undefined) return;
  dropScene(live);
  lightUp(live, live.luminaires);
  const level = levelNow(live);
  const content = liveContent(live.solids, {
    grass: level.grass,
    look: live.look,
    mirrors: level.mirrors,
  });
  content.materials.lit(live.luminaires.length > 0);
  live.clip.show(live.cut, live.solids);
  const stage = stageOf({ ...live, renderer, content }, level.shadowMap);
  extras(live, stage.scene);
  const pipeline = level.post ? postPipeline(renderer, stage.scene, live.cam.camera) : undefined;
  live.selection.show(live.solids, live.selected);
  Object.assign(live, { content, stage, pipeline, dirty: true, ready: false });
  const done = (): void => {
    if (live.stage !== stage) return;
    Object.assign(live, { ready: true, dirty: true });
    onReady();
  };
  const compiling = pipeline?.compile() ?? renderer.compileAsync(stage.scene, live.cam.camera);
  compiling.then(done, done);
  // The photographed daylight (daylight.ts) arrives once; the stage relights with it.
  void loadDaylight().then(() => {
    if (live.stage !== stage) return;
    stage.apply(live.environment, true);
    Object.assign(live, { dirty: true });
    onReady();
  });
};

/** Resolves when the GPU has the shaders of what is about to join the scene. */
const compiled = async (live: Live, group: Object3D): Promise<void> => {
  if (live.stage === undefined) return;
  await live.renderer?.compileAsync(group, live.cam.camera, live.stage.scene);
};

/** Loads the library's models again when they changed; each group shows when its file is in. */
export const reloadModels = (
  live: Live,
  models: readonly LibraryPlacement[],
  imported: (assetId: string) => Uint8Array | undefined,
  draw: () => void,
): void => {
  if (models === live.modelRequests) return;
  live.modelAbort?.abort();
  live.models?.root.removeFromParent();
  live.models?.dispose();
  const abort = new AbortController();
  const set = modelSet(models, {
    imported,
    eye: toScene(live.cam.pose().eye),
    bias: levelNow(live).detail,
    signal: abort.signal,
    prepare: (group) => compiled(live, group),
    onGroup: () => {
      live.lamps.refresh();
      live.stage?.reshadow();
      draw();
    },
  });
  live.clip.group.add(set.root);
  Object.assign(live, { models: set, modelRequests: models, modelAbort: abort });
};

/** The lights again, for other lamps or for another quality's limits. */
const lightUp = (live: Live, luminaires: readonly LightPlacement[]): void => {
  live.lamps.root.removeFromParent();
  live.lamps.dispose();
  const lamps = artificialLights(luminaires, levelNow(live).lights);
  live.stage?.scene.add(lamps.root);
  Object.assign(live, { lamps, luminaires, lastLamps: 0 });
};

export const relamp = (live: Live, luminaires: readonly LightPlacement[], power: number): void => {
  Object.assign(live, { lampPower: power, lastLamps: 0 });
  if (luminaires === live.luminaires) return;
  lightUp(live, luminaires);
  // Real light inside: the windows need no glow of their own.
  live.content?.materials.lit(luminaires.length > 0);
};

export const disposeLive = (live: Live): void => {
  live.modelAbort?.abort();
  dropScene(live);
  live.models?.dispose();
  live.lamps.dispose();
  live.rain.dispose();
  live.selection.dispose();
  live.clip.dispose();
  clearOverlay(live.overlay);
  live.cam.controls.dispose();
  void Promise.resolve(live.renderer?.dispose());
};
