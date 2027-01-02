/// <reference lib="dom" />
/**
 * The architectural render (M5C.16, M7.10, ADR-059, ADR-060): a picture in seconds to a couple
 * of minutes, in the style of architectural real-time renderers: physical sky and sun (or moon
 * and lamps at night), weather, procedural PBR materials, library plants and grass, ambient
 * occlusion and a little bloom (post-pipeline.ts). It rasterises; quality comes from the
 * preset (render-presets.ts): size, shadow map and the number of frames averaged for
 * antialiasing and soft shadows. The path tracer (path-trace.ts) stays as the "fotorrealista"
 * level.
 *
 * WebGPURenderer runs on WebGPU and falls back to WebGL 2 by itself, so it works on machines the
 * path tracer cannot use. Nothing leaves the machine.
 */
import { ACESFilmicToneMapping, PCFShadowMap, PerspectiveCamera, Vector3 } from "three";
import { WebGPURenderer } from "three/webgpu";
import type { Vec3 } from "@grafita/core";
import type { LibraryPlacement, LightPlacement, Solid } from "@grafita/views";
import { environmentOf, type EnvironmentInput } from "../../environment/environment.ts";
import { pngBytes } from "../../webgl/pick.ts";
import { FOV } from "../../webgl/stage.ts";
import type { CutPlane } from "../../scene/cut-plane.ts";
import { toScene } from "../realistic-geometry.ts";
import { MOST_SHADOWS } from "../../live/quality.ts";
import { PRESETS, type PresetSettings, type RenderPreset } from "../render-presets.ts";
import { accumulateFrames } from "./accumulate-frames.ts";
import { artificialLights, clusterLights, type LightLimits } from "./artificial-lights.ts";
import { postPipeline } from "./post-pipeline.ts";
import { realisticContent } from "./realistic-content.ts";
import { realisticStage } from "./realistic-scene.ts";
import { loadDaylight } from "./daylight.ts";

export interface RealisticRequest {
  readonly solids: readonly Solid[];
  /** The content library's models (M8). */
  readonly models?: readonly LibraryPlacement[] | undefined;
  readonly imported?: ((assetId: string) => Uint8Array | undefined) | undefined;
  readonly eye: Vec3;
  readonly target: Vec3;
  /** Vertical angle of view in degrees, as on the screen. */
  readonly lens?: number | undefined;
  readonly environment: EnvironmentInput;
  /** The model's lights, and what multiplies them all. */
  readonly luminaires?: readonly LightPlacement[] | undefined;
  readonly lampPower?: number | undefined;
  /** In stops, over the environment's own, as in the live view. */
  readonly exposure?: number | undefined;
  readonly preset: RenderPreset;
  readonly plane?: CutPlane | undefined;
  /** 0 to 1, after each step. */
  readonly onProgress?: ((done: number) => void) | undefined;
  readonly signal: AbortSignal;
}

/** Sharper shadows than the live view's: a render draws each once. */
const RENDER_LIGHTS: LightLimits = { count: 256, shadows: MOST_SHADOWS, shadowMap: 2048, fuse: 0 };

/**
 * Each mirror is a picture of its own, smoothed: at the render's full size a few would fill the
 * memory of a small machine.
 */
const RENDER_MIRRORS = { count: 2, glass: 3, scale: 0.5 };

/** Read through a call: the signal changes while the render awaits. */
const cancelled = (signal: AbortSignal): boolean => signal.aborted;

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

const cameraOf = (request: RealisticRequest, preset: PresetSettings): PerspectiveCamera => {
  const camera = new PerspectiveCamera(
    request.lens ?? FOV,
    preset.width / preset.height,
    0.05,
    6000,
  );
  camera.position.set(...toScene(request.eye));
  camera.lookAt(new Vector3(...toScene(request.target)));
  camera.updateMatrixWorld();
  return camera;
};

const rendererOf = async (canvas: HTMLCanvasElement, preset: PresetSettings) => {
  const renderer = new WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  clusterLights(renderer);
  renderer.setPixelRatio(1);
  renderer.setSize(preset.width * preset.supersample, preset.height * preset.supersample, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  return renderer;
};

/** The shadow map the GPU can hold: WebGL 2 stops at 4096 in practice. */
const shadowFor = (renderer: WebGPURenderer, preset: PresetSettings): number => {
  const webgl = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend === true;
  return Math.min(preset.shadowMap, webgl ? 4096 : 8192);
};

type Disposers = (() => void)[];

const sceneOf = async (renderer: WebGPURenderer, request: RealisticRequest, d: Disposers) => {
  const preset = PRESETS[request.preset];
  const content = await realisticContent({
    ...request,
    eye: toScene(request.eye),
    mirrors: RENDER_MIRRORS,
  });
  d.push(content.dispose);
  const environment = environmentOf(request.environment);
  await loadDaylight();
  const stage = realisticStage(renderer, content.root, content.bounds, {
    materials: content.materials,
    environment,
    shadowMap: shadowFor(renderer, preset),
    ground: content.ground,
  });
  d.push(stage.dispose);
  const luminaires = request.luminaires ?? [];
  content.materials.lit(luminaires.length > 0);
  content.materials.weather(environment.wetness, environment.night);
  const lamps = artificialLights(luminaires, RENDER_LIGHTS);
  const state = { night: environment.night, power: request.lampPower ?? 1, eye: request.eye };
  // Nothing to fade from: every shadow at once.
  lamps.apply(state, Infinity);
  stage.scene.add(lamps.root);
  d.push(lamps.dispose);
  Object.assign(renderer, {
    toneMappingExposure: environment.exposure * 2 ** (request.exposure ?? 0),
  });
  return { stage, environment, preset, mirrors: content.materials.mirrors };
};

/** Renders the view; undefined when cancelled. */
export const renderRealistic = async (
  request: RealisticRequest,
): Promise<Uint8Array | undefined> => {
  const canvas = document.createElement("canvas");
  const renderer = await rendererOf(canvas, PRESETS[request.preset]);
  const disposers: Disposers = [];
  try {
    request.onProgress?.(0.05);
    const { stage, environment, preset, mirrors } = await sceneOf(renderer, request, disposers);
    request.onProgress?.(0.5);
    if (cancelled(request.signal)) return undefined;
    const camera = cameraOf(request, preset);
    mirrors.face(camera.position);
    const pipeline = postPipeline(renderer, stage.scene, camera);
    disposers.push(pipeline.dispose);
    await pipeline.compile();
    // The first frames build the shadow map and the pipeline's targets.
    for (let frame = 0; frame < 2; frame += 1) {
      await nextFrame();
      if (cancelled(request.signal)) return undefined;
      pipeline.render();
    }
    request.onProgress?.(0.6);
    // What they show stays: drawing them again for every frame would take most of the time.
    mirrors.turns.begin("still");
    const picture = await accumulateFrames({
      canvas,
      camera,
      environment,
      apply: (env) => {
        stage.apply(env, false);
      },
      draw: pipeline.render,
      width: preset.width,
      height: preset.height,
      frames: preset.frames,
      onFrame: (done) => request.onProgress?.(0.6 + 0.4 * done),
      cancelled: () => cancelled(request.signal),
    });
    return picture === undefined ? undefined : pngBytes(picture.toDataURL("image/png"));
  } finally {
    await nextFrame();
    disposers.reverse().forEach((dispose) => {
      dispose();
    });
    void Promise.resolve(renderer.dispose());
  }
};
