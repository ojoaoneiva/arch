/// <reference lib="dom" />
/**
 * The photorealistic render (M5C.7, ADR-049, ADR-056): path tracing on the GPU with
 * three-gpu-pathtracer (MIT, WebGPU, nothing fetched). It runs on its own canvas, one round of
 * samples per animation frame, so the app keeps answering; it reports its progress and stops
 * at once when the signal aborts. The result is PNG bytes.
 */
import { ACESFilmicToneMapping, PerspectiveCamera, Vector3, WebGPURenderer } from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import type { Vec3 } from "@grafita/core";
import type { LibraryPlacement, LightPlacement, Solid } from "@grafita/views";
import { environmentOf, type EnvironmentInput } from "../environment/environment.ts";
import { scenePlane } from "../live/gpu/live-clip.ts";
import { loadDaylight } from "../realistic/gpu/daylight.ts";
import { realisticContent } from "../realistic/gpu/realistic-content.ts";
import { groundOf } from "../realistic/gpu/realistic-scene.ts";
import { toScene } from "../realistic/realistic-geometry.ts";
import type { CutPlane } from "../scene/cut-plane.ts";
import { pngBytes } from "../webgl/pick.ts";
import { FOV } from "../webgl/stage.ts";
import { photoScene } from "./photo-scene.ts";

export interface PhotorealRequest {
  readonly solids: readonly Solid[];
  /** The content library's models (M8), the lamps and what multiplies them, as the live view. */
  readonly models?: readonly LibraryPlacement[] | undefined;
  readonly imported?: ((assetId: string) => Uint8Array | undefined) | undefined;
  readonly luminaires?: readonly LightPlacement[] | undefined;
  readonly lampPower?: number | undefined;
  readonly environment: EnvironmentInput;
  /** In stops, over the environment's own. */
  readonly exposure?: number | undefined;
  readonly eye: Vec3;
  readonly target: Vec3;
  /** Vertical angle of view in degrees, as on the screen. */
  readonly lens?: number | undefined;
  readonly plane?: CutPlane | undefined;
  /** Pixels; 4:3 as on the interior reference unless the caller asks otherwise. */
  readonly width: number;
  readonly height: number;
  /** Samples per pixel to reach; more is cleaner and slower. */
  readonly samples: number;
  /** 0 to 1, after each round. */
  readonly onProgress?: ((done: number) => void) | undefined;
  readonly signal: AbortSignal;
}

export type PhotorealError = "unavailable" | "failed";

/** Whether this machine can trace: WebGPU with an adapter. */
export const photorealAvailable = async (): Promise<boolean> => {
  const { gpu } = navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } };
  if (gpu === undefined) return false;
  return (await gpu.requestAdapter().catch(() => null)) !== null;
};

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

const cameraOf = (request: PhotorealRequest): PerspectiveCamera => {
  const aspect = request.width / request.height;
  const camera = new PerspectiveCamera(request.lens ?? FOV, aspect, 0.05, 6000);
  camera.position.set(...toScene(request.eye));
  camera.lookAt(new Vector3(...toScene(request.target)));
  camera.updateMatrixWorld();
  return camera;
};

/** Grass costs the tracer more than it shows from eye height. */
const GRASS = 20_000;

/** The models on the side a cut plane keeps. */
const kept = ({ models = [], plane }: PhotorealRequest): readonly LibraryPlacement[] => {
  if (plane === undefined) return models;
  const cut = scenePlane(plane);
  return models.filter((m) => cut.distanceToPoint(new Vector3(...toScene(m.base))) >= 0);
};

type Disposers = (() => void)[];

const sceneOf = async (request: PhotorealRequest, d: Disposers) => {
  const environment = environmentOf(request.environment);
  const content = await realisticContent({
    ...request,
    models: kept(request),
    eye: toScene(request.eye),
    grass: GRASS,
  });
  d.push(content.dispose);
  await loadDaylight();
  const ground = groundOf(content.ground, content.materials);
  content.root.add(ground);
  const { scene, dispose } = photoScene({
    root: content.root,
    environment,
    luminaires: request.luminaires ?? [],
    lampPower: request.lampPower ?? 1,
  });
  d.push(() => {
    ground.geometry.dispose();
    dispose();
  });
  return { scene, exposure: environment.exposure * 2 ** (request.exposure ?? 0) };
};

/**
 * The last frame, copied to a 2D canvas in the same task as it is drawn: a WebGPU canvas is
 * cleared once the frame is shown, so reading it later gives an empty picture.
 */
const captured = async (
  tracer: WebGPUPathTracer,
  canvas: HTMLCanvasElement,
): Promise<Uint8Array> => {
  await nextFrame();
  tracer.renderSample();
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext("2d")?.drawImage(canvas, 0, 0);
  return pngBytes(copy.toDataURL("image/png"));
};

/** Frames between two readings of the sample counts (each reading waits for the GPU). */
const CHECK_EVERY = 12;

/**
 * One round of samples per frame until the average pixel has `samples` of them; the kernels
 * compile during the first frames, which count for nothing. False when cancelled.
 */
const traced = async (tracer: WebGPUPathTracer, request: PhotorealRequest): Promise<boolean> => {
  for (let frame = 1; ; frame += 1) {
    await nextFrame();
    if (request.signal.aborted) return false;
    tracer.renderSample();
    if (frame % CHECK_EVERY !== 0) continue;
    const { avg } = await tracer.getSampleCountsAsync();
    request.onProgress?.(Math.min(1, avg / request.samples));
    if (avg >= request.samples) return true;
  }
};

/** Read through a call: the signal changes while the scene loads. */
const stopped = (signal: AbortSignal): boolean => signal.aborted;

/** Traces the view; undefined when cancelled. */
export const renderPhotoreal = async (
  request: PhotorealRequest,
): Promise<Uint8Array | undefined> => {
  const canvas = document.createElement("canvas");
  const renderer = new WebGPURenderer({ canvas, antialias: false });
  const disposers: Disposers = [];
  const tracer = new WebGPUPathTracer(renderer);
  try {
    await renderer.init();
    const { scene, exposure } = await sceneOf(request, disposers);
    if (stopped(request.signal)) return undefined;
    renderer.setPixelRatio(1);
    renderer.setSize(request.width, request.height, false);
    Object.assign(renderer, { toneMapping: ACESFilmicToneMapping, toneMappingExposure: exposure });
    Object.assign(tracer, {
      maxBounces: 7,
      maxTransparentBounces: 12,
      dynamicLowRes: false,
      renderDelay: 0,
      fadeDuration: 0,
    });
    await tracer.setScene(scene, cameraOf(request));
    if (!(await traced(tracer, request))) return undefined;
    return await captured(tracer, canvas);
  } finally {
    // Readings of the GPU still in flight finish before their buffers go.
    await nextFrame();
    await nextFrame();
    tracer.dispose();
    disposers.reverse().forEach((dispose) => {
      dispose();
    });
    void Promise.resolve(renderer.dispose());
  }
};
