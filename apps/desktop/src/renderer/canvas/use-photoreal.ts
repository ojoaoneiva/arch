/**
 * Runs a photorealistic render (M5C.7) of what the 3D view shows: its solids, its camera, its
 * sun and its cut plane. A job is handed in by the 3D pane, which shows the progress and can
 * cancel it; the canvas only knows where the camera is.
 */
import { renderPhotoreal, photorealAvailable, type Renderer3d } from "@grafita/render3d";
import { cutPlaneOf } from "@grafita/render3d";
import type { Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { useEffect, useRef } from "react";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";

export type PhotorealFailure = "unavailable" | "failed";

export interface PhotorealJob {
  readonly id: number;
  readonly signal: AbortSignal;
  readonly onProgress: (done: number) => void;
  /** The PNG, or undefined when cancelled. */
  readonly onDone: (png: Uint8Array | undefined) => void;
  readonly onFail: (failure: PhotorealFailure) => void;
}

/** 4:3 as on "Render interno · referência"; about a minute on a laptop GPU (M5C.7). */
export const PHOTOREAL_SIZE = { width: 1200, height: 900 } as const;
export const PHOTOREAL_SAMPLES = 96;

interface Scene {
  readonly solids: readonly Solid[];
  readonly settings: View3dSettings;
  readonly sun: Vec3 | undefined;
}

const run = async (renderer: Renderer3d, scene: Scene, job: PhotorealJob): Promise<void> => {
  if (!(await photorealAvailable())) {
    job.onFail("unavailable");
    return;
  }
  const { cut } = scene.settings;
  const png = await renderPhotoreal({
    solids: scene.solids,
    ...renderer.camera(),
    sun: scene.sun,
    plane: cut === undefined ? undefined : cutPlaneOf(cut),
    ...PHOTOREAL_SIZE,
    samples: PHOTOREAL_SAMPLES,
    onProgress: job.onProgress,
    signal: job.signal,
  });
  job.onDone(png);
};

export const usePhotoreal = (
  renderer: React.RefObject<Renderer3d | undefined>,
  scene: Scene,
  job: PhotorealJob | undefined,
): void => {
  const latest = useRef(scene);
  latest.current = scene;
  useEffect(() => {
    const current = renderer.current;
    if (job === undefined || current === undefined) return;
    run(current, latest.current, job).catch(() => {
      job.onFail("failed");
    });
  }, [renderer, job]);
};
