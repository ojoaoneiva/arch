/**
 * Runs a render of what the 3D view shows: its solids, its trees, its camera, its sun, weather
 * and lamps, and its cut plane. The architectural render (ADR-059, ADR-060) rasterises with sky,
 * soft shadows, PBR materials and grown trees, in four presets from Rascunho (seconds) to Ultra
 * (M7.10), on WebGPU or WebGL 2; "fotorrealista" path traces for about a minute and needs WebGPU
 * (M5C.7). A job is handed in by the 3D pane, which shows the progress and can cancel it; the
 * canvas only knows where the camera is.
 */
import {
  photorealAvailable,
  renderPhotoreal,
  renderRealistic,
  type RenderPreset,
  type Renderer3d,
  type TreeRequest,
} from "@grafita/render3d";
import { cutPlaneOf } from "@grafita/render3d";
import type { Model, Phase, Vec3 } from "@grafita/core";
import { luminairePlacements, vegetationPlacements, type Solid } from "@grafita/views";
import { useEffect, useMemo, useRef } from "react";
import { environmentInput, sunVector, type View3dSettings } from "../editor/bim/view3d-options.ts";
import { useLibraryScene, type LibraryScene } from "./library-scene.ts";

export type PhotorealFailure = "unavailable" | "failed";

/** The architectural presets (M7.10) and the path tracer (ADR-059). */
export type RenderLevel = RenderPreset | "photoreal";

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

interface Scene extends LibraryScene {
  readonly solids: readonly Solid[];
  readonly settings: View3dSettings;
  readonly sun: Vec3 | undefined;
  readonly trees: readonly TreeRequest[];
  readonly model: Model;
  readonly luminaires: readonly Vec3[];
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
  if (job.level !== "photoreal") {
    job.onDone(
      await renderRealistic({
        ...view(renderer, scene, job),
        trees: scene.trees,
        models: scene.models,
        imported: scene.imported,
        environment: environmentInput(scene.model, scene.settings),
        luminaires: scene.luminaires,
        preset: job.level,
      }),
    );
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
  const luminaires = useMemo(
    () => luminairePlacements(model, { phases, explode: settings.explode }),
    [model, phases, settings.explode],
  );
  const library = useLibraryScene(model, phases, settings.explode);
  const scene: Scene = { ...shown, ...library, sun: sunVector(model, settings), trees, luminaires };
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
