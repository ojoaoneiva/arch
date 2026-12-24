/**
 * Runs a render of what the 3D view shows: its solids, its trees, its camera, its sun and its
 * cut plane. Two levels (ADR-059): "realista" rasterises in seconds with sky, soft shadows, PBR
 * materials and grown trees (M5C.16), on WebGPU or WebGL 2; "fotorrealista" path traces for
 * about a minute and needs WebGPU (M5C.7). A job is handed in by the 3D pane, which shows the progress and can
 * cancel it; the canvas only knows where the camera is.
 */
import {
  photorealAvailable,
  renderPhotoreal,
  renderRealistic,
  type Renderer3d,
  type TreeRequest,
} from "@grafita/render3d";
import { cutPlaneOf } from "@grafita/render3d";
import type { Model, Phase, Vec3 } from "@grafita/core";
import { vegetationPlacements, type Solid } from "@grafita/views";
import { useEffect, useMemo, useRef } from "react";
import { sunVector, type View3dSettings } from "../editor/bim/view3d-options.ts";

export type PhotorealFailure = "unavailable" | "failed";

/** The two levels of render (ADR-059). */
export type RenderLevel = "realistic" | "photoreal";

export interface PhotorealJob {
  readonly id: number;
  readonly level: RenderLevel;
  readonly signal: AbortSignal;
  readonly onProgress: (done: number) => void;
  /** The PNG, or undefined when cancelled. */
  readonly onDone: (png: Uint8Array | undefined) => void;
  readonly onFail: (failure: PhotorealFailure) => void;
}

/** 4:3 as on "Render interno · referência"; about a minute on a laptop GPU (M5C.7). */
export const PHOTOREAL_SIZE = { width: 1200, height: 900 } as const;
export const PHOTOREAL_SAMPLES = 96;

/** What the 3D view shows. */
interface Shown {
  readonly solids: readonly Solid[];
  readonly settings: View3dSettings;
  readonly model: Model;
  readonly phases: ReadonlySet<Phase> | undefined;
}

interface Scene {
  readonly solids: readonly Solid[];
  readonly settings: View3dSettings;
  readonly sun: Vec3 | undefined;
  readonly trees: readonly TreeRequest[];
}

const view = (renderer: Renderer3d, scene: Scene, job: PhotorealJob) => {
  const { cut } = scene.settings;
  return {
    solids: scene.solids,
    ...renderer.camera(),
    sun: scene.sun,
    plane: cut === undefined ? undefined : cutPlaneOf(cut),
    ...PHOTOREAL_SIZE,
    onProgress: job.onProgress,
    signal: job.signal,
  };
};

const run = async (renderer: Renderer3d, scene: Scene, job: PhotorealJob): Promise<void> => {
  if (job.level === "realistic") {
    job.onDone(await renderRealistic({ ...view(renderer, scene, job), trees: scene.trees }));
    return;
  }
  if (!(await photorealAvailable())) {
    job.onFail("unavailable");
    return;
  }
  job.onDone(await renderPhotoreal({ ...view(renderer, scene, job), samples: PHOTOREAL_SAMPLES }));
};

export const usePhotoreal = (
  renderer: React.RefObject<Renderer3d | undefined>,
  shown: Shown,
  job: PhotorealJob | undefined,
): void => {
  const { model, phases, settings } = shown;
  const trees = useMemo(
    () => vegetationPlacements(model, { phases, explode: settings.explode }),
    [model, phases, settings.explode],
  );
  const scene: Scene = { ...shown, sun: sunVector(model, settings), trees };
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
