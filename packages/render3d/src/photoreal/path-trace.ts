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
import type { Solid } from "@grafita/views";
import type { CutPlane } from "../scene/cut-plane.ts";
import { pngBytes } from "../webgl/pick.ts";
import { FOV } from "../webgl/stage.ts";
import { cutSolids } from "../scene/cut-solids.ts";
import { disposePhotoScene, photoScene } from "./photo-scene.ts";

export interface PhotorealRequest {
  readonly solids: readonly Solid[];
  readonly eye: Vec3;
  readonly target: Vec3;
  /** Vertical angle of view in degrees, as on the screen. */
  readonly lens?: number | undefined;
  readonly sun: Vec3 | undefined;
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
  const camera = new PerspectiveCamera(
    request.lens ?? FOV,
    request.width / request.height,
    10,
    1e7,
  );
  camera.up.set(0, 0, 1);
  camera.position.set(request.eye.x, request.eye.y, request.eye.z);
  camera.lookAt(new Vector3(request.target.x, request.target.y, request.target.z));
  camera.updateMatrixWorld();
  return camera;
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

/** Traces the view; undefined when cancelled. */
export const renderPhotoreal = async (
  request: PhotorealRequest,
): Promise<Uint8Array | undefined> => {
  const canvas = document.createElement("canvas");
  const renderer = new WebGPURenderer({ canvas, antialias: false });
  const scene = photoScene(cutSolids(request.solids, request.plane), request.sun);
  const tracer = new WebGPUPathTracer(renderer);
  try {
    await renderer.init();
    renderer.setPixelRatio(1);
    renderer.setSize(request.width, request.height, false);
    renderer.toneMapping = ACESFilmicToneMapping;
    Object.assign(tracer, { maxBounces: 6, dynamicLowRes: false, renderDelay: 0, fadeDuration: 0 });
    await tracer.setScene(scene, cameraOf(request));
    if (!(await traced(tracer, request))) return undefined;
    return await captured(tracer, canvas);
  } finally {
    // Readings of the GPU still in flight finish before their buffers go.
    await nextFrame();
    await nextFrame();
    tracer.dispose();
    disposePhotoScene(scene);
    void Promise.resolve(renderer.dispose());
  }
};
