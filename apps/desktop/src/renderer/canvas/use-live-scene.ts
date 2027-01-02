/**
 * What only the live realistic view needs (M7.3, M7.5, M7.6): the library's models and the
 * lamps of the model, the hour, weather, wind and exposure of the view, and the machine's quality. Handed
 * over whenever one changes or a new engine starts.
 */
import type { Model } from "@grafita/core";
import type { LiveRenderer, Quality, Renderer3d } from "@grafita/render3d";
import { luminairePlacements, type SolidFilter } from "@grafita/views";
import { useEffect, useMemo } from "react";
import { environmentInput, type View3dSettings } from "../editor/bim/view3d-options.ts";
import { useLibraryScene } from "./library-scene.ts";

const isLive = (renderer: Renderer3d | undefined): renderer is LiveRenderer =>
  renderer !== undefined && "environment" in renderer;

/** The paper maquette stands in its studio (M10.16): no lamps, real plants nor weather. */
const BARE: Parameters<LiveRenderer["scenery"]>[0] = { luminaires: [], models: [] };
const STUDIO: Parameters<LiveRenderer["environment"]>[0] = {
  sun: { x: 0, y: 0, z: 1 },
  weather: "clear",
  wind: 0,
};

export interface LiveSceneInput {
  readonly model: Model;
  readonly settings: View3dSettings;
  readonly filter: SolidFilter;
  readonly quality: Quality;
  readonly version: number;
}

export const useLiveScene = (
  renderer: React.RefObject<Renderer3d | undefined>,
  { model, settings, filter, quality, version }: LiveSceneInput,
): void => {
  const luminaires = useMemo(() => luminairePlacements(model, filter), [model, filter]);
  const { models, imported } = useLibraryScene(model, filter);
  const maquette = settings.style === "model-paper";
  useEffect(() => {
    const current = renderer.current;
    if (!isLive(current)) return;
    const { lamps: lampPower, stillWater } = settings;
    current.scenery(maquette ? BARE : { luminaires, lampPower, stillWater, models, imported });
  }, [
    renderer,
    luminaires,
    settings.lamps,
    settings.stillWater,
    models,
    imported,
    maquette,
    version,
  ]);
  useEffect(() => {
    const current = renderer.current;
    if (!isLive(current)) return;
    if (maquette) current.environment(STUDIO, 0);
    else current.environment(environmentInput(model, settings), settings.exposure ?? 0);
  }, [renderer, model, settings, maquette, version]);
  useEffect(() => {
    const current = renderer.current;
    if (isLive(current)) current.quality(quality);
  }, [renderer, quality, version]);
};
