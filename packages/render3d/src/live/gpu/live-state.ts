/// <reference lib="dom" />
/**
 * The state of the live realistic view (M7.3) and how it is (re)built: the content, the stage
 * around it (sky, light, ground), the trees, the library's models (M8), the night lamps, the
 * rain and the selection. The building shows first; trees arrive when grown and models as
 * their files load, nearest first (progressive loading).
 *
 * Shaders are compiled ahead (`compileAsync`) before anything is drawn or joins the scene:
 * otherwise the first frame compiles them one by one and the window freezes for seconds.
 */
import type { Scene } from "three";
import type { RenderPipeline, WebGPURenderer } from "three/webgpu";
import type { ElementId, Vec3 } from "@grafita/core";
import type { LibraryPlacement, Solid } from "@grafita/views";
import { modelSet, type ModelSet } from "../../library/gpu/model-set.ts";
import { toScene } from "../../realistic/realistic-geometry.ts";
import { environmentOf, type Environment } from "../../environment/environment.ts";
import { boundsOf, type Bounds } from "../../scene/camera-math.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import type { TreeRequest } from "../../realistic/tree-placement.ts";
import { nightLights, type NightLights } from "../../realistic/gpu/night-lights.ts";
import { postPipeline } from "../../realistic/gpu/post-pipeline.ts";
import { rainOf, type Rain } from "../../realistic/gpu/rain.ts";
import { realisticStage, type RealisticStage } from "../../realistic/gpu/realistic-scene.ts";
import { growTrees, type TreeSet } from "../../realistic/gpu/realistic-trees.ts";
import {
  FULL_RESOLUTION,
  levelOf,
  type GpuInfo,
  type Quality,
  type QualityLevel,
  type Resolution,
} from "../quality.ts";
import { liveContent, type LiveContent } from "./live-content.ts";
import type { LiveCamera } from "./live-camera.ts";
import { liveSelection, type LiveSelection } from "./live-selection.ts";

/** Lamps lit at once in the live view at night. */
export const LIVE_LAMPS = 12;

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
  pipeline: RenderPipeline | undefined;
  trees: TreeSet | undefined;
  treeRequests: readonly TreeRequest[];
  treeAbort: AbortController | undefined;
  models: ModelSet | undefined;
  modelRequests: readonly LibraryPlacement[];
  modelAbort: AbortController | undefined;
  lamps: NightLights;
  luminaires: readonly Vec3[];
  readonly rain: Rain;
  readonly selection: LiveSelection;
  selected: ReadonlySet<ElementId>;
  solids: readonly Solid[];
  cut: CutPlane | undefined;
  north: number;
  quality: Quality;
  environment: Environment;
  blend: Blend | undefined;
  exposure: number;
  resolution: Resolution;
  lastMove: number;
  lastSky: number;
  lastLamps: number;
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

export const initialLive = (cam: LiveCamera): Live => ({
  renderer: undefined,
  gpu: { webgpu: true, maxTextureSize: 8192, integrated: false },
  cam,
  content: undefined,
  stage: undefined,
  pipeline: undefined,
  trees: undefined,
  treeRequests: [],
  treeAbort: undefined,
  models: undefined,
  modelRequests: [],
  modelAbort: undefined,
  lamps: nightLights([], 0),
  luminaires: [],
  rain: rainOf(),
  selection: liveSelection(),
  selected: new Set(),
  solids: [],
  cut: undefined,
  north: 0,
  quality: "auto",
  environment: NOON,
  blend: undefined,
  exposure: 0,
  resolution: FULL_RESOLUTION,
  lastMove: 0,
  lastSky: 0,
  lastLamps: 0,
  dirty: true,
  looping: false,
  framed: false,
  ready: false,
});

export const levelNow = (live: Live): QualityLevel => levelOf(live.quality, live.gpu);

const extras = (live: Live, scene: Scene): void => {
  scene.add(live.lamps.root, live.rain.mesh, live.selection.mesh);
  if (live.trees !== undefined) scene.add(live.trees.root);
  if (live.models !== undefined) scene.add(live.models.root);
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

/** Builds the content and the stage again (solids, cut or quality changed); `onReady` once compiled. */
export const rebuild = (live: Live, onReady: () => void): void => {
  const renderer = live.renderer;
  if (renderer === undefined) return;
  dropScene(live);
  const level = levelNow(live);
  const content = liveContent(live.solids, { plane: live.cut, grass: level.grass });
  const stage = realisticStage(renderer, content.root, boundsWithin({ ...live, content }), {
    materials: content.materials,
    environment: live.environment,
    shadowMap: level.shadowMap,
  });
  extras(live, stage.scene);
  const pipeline = level.post ? postPipeline(renderer, stage.scene, live.cam.camera) : undefined;
  live.selection.show(live.solids, live.selected);
  Object.assign(live, { content, stage, pipeline, dirty: true, ready: false });
  const done = (): void => {
    if (live.stage !== stage) return;
    Object.assign(live, { ready: true, dirty: true });
    onReady();
  };
  renderer.compileAsync(stage.scene, live.cam.camera).then(done, done);
};

/** Grows the trees again when they changed; they join the scene when ready. */
export const regrowTrees = (live: Live, trees: readonly TreeRequest[], draw: () => void): void => {
  if (trees === live.treeRequests && live.trees !== undefined) return;
  live.treeAbort?.abort();
  const abort = new AbortController();
  Object.assign(live, { treeRequests: trees, treeAbort: abort });
  growTrees(trees, abort.signal, "live")
    .then((grown) => {
      if (abort.signal.aborted) {
        grown.dispose();
        return;
      }
      const scene = live.stage?.scene;
      const compiled =
        live.renderer === undefined || scene === undefined
          ? Promise.resolve()
          : live.renderer.compileAsync(grown.root, live.cam.camera, scene);
      return compiled.then(() => {
        if (abort.signal.aborted) {
          grown.dispose();
          return;
        }
        if (live.trees !== undefined) live.stage?.scene.remove(live.trees.root);
        live.trees?.dispose();
        live.stage?.scene.add(grown.root);
        Object.assign(live, { trees: grown });
        draw();
      });
    })
    .catch(() => undefined);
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
  if (live.models !== undefined) live.stage?.scene.remove(live.models.root);
  live.models?.dispose();
  const abort = new AbortController();
  const set = modelSet(models, {
    imported,
    eye: toScene(live.cam.pose().eye),
    bias: levelNow(live).post ? 1 : 0.7,
    signal: abort.signal,
    onGroup: draw,
  });
  live.stage?.scene.add(set.root);
  Object.assign(live, { models: set, modelRequests: models, modelAbort: abort });
};

export const relamp = (live: Live, luminaires: readonly Vec3[]): void => {
  if (luminaires === live.luminaires) return;
  live.stage?.scene.remove(live.lamps.root);
  live.lamps.dispose();
  const lamps = nightLights(luminaires, LIVE_LAMPS);
  live.stage?.scene.add(lamps.root);
  Object.assign(live, { lamps, luminaires, lastLamps: 0 });
};

export const disposeLive = (live: Live): void => {
  live.treeAbort?.abort();
  live.modelAbort?.abort();
  dropScene(live);
  live.trees?.dispose();
  live.models?.dispose();
  live.lamps.dispose();
  live.rain.dispose();
  live.selection.dispose();
  live.cam.controls.dispose();
  void Promise.resolve(live.renderer?.dispose());
};
