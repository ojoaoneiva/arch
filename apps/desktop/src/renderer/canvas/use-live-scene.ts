/**
 * What only the live realistic view needs (M7.3, M7.5, M7.6): the library's models and the
 * lamps of the model, the hour, weather, wind and exposure of the view, and the machine's quality. Handed
 * over whenever one changes or a new engine starts.
 */
import type { Model, Phase } from "@grafita/core";
import type { LiveRenderer, Quality, Renderer3d } from "@grafita/render3d";
import { luminairePlacements } from "@grafita/views";
import { useEffect, useMemo } from "react";
import { environmentInput, type View3dSettings } from "../editor/bim/view3d-options.ts";
import { useLibraryScene } from "./library-scene.ts";

const isLive = (renderer: Renderer3d | undefined): renderer is LiveRenderer =>
  renderer !== undefined && "environment" in renderer;

export interface LiveSceneInput {
  readonly model: Model;
  readonly settings: View3dSettings;
  readonly phases: ReadonlySet<Phase> | undefined;
  readonly quality: Quality;
  readonly version: number;
}

export const useLiveScene = (
  renderer: React.RefObject<Renderer3d | undefined>,
  { model, settings, phases, quality, version }: LiveSceneInput,
): void => {
  const { explode } = settings;
  const luminaires = useMemo(
    () => luminairePlacements(model, { phases, explode }),
    [model, phases, explode],
  );
  const { models, imported } = useLibraryScene(model, phases, explode);
  useEffect(() => {
    const current = renderer.current;
    if (isLive(current)) current.scenery({ luminaires, models, imported });
  }, [renderer, luminaires, models, imported, version]);
  useEffect(() => {
    const current = renderer.current;
    if (isLive(current))
      current.environment(environmentInput(model, settings), settings.exposure ?? 0);
  }, [renderer, model, settings, version]);
  useEffect(() => {
    const current = renderer.current;
    if (isLive(current)) current.quality(quality);
  }, [renderer, quality, version]);
};
