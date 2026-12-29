/**
 * What the realistic views need of the project for the content library (M8, ADR-062,
 * ADR-063): the models placed from the library, the bytes of the glTF files the designer
 * imported (kept as base64 assets, decoded once per asset), and the project's own materials.
 */
import { fromBase64, GLB_MIME, type ImageAsset, type Model, type Phase } from "@grafita/core";
import { setProjectMaterials } from "@grafita/render3d";
import { libraryPlacements, type LibraryPlacement } from "@grafita/views";
import { useLayoutEffect, useMemo } from "react";

const decoded = new WeakMap<ImageAsset, Uint8Array>();

/** The bytes of an imported model, by its asset id; undefined for anything else. */
export const importedModels =
  (assets: Model["assets"]) =>
  (assetId: string): Uint8Array | undefined => {
    const asset = assets.get(assetId as ImageAsset["id"]);
    if (asset === undefined || asset.mime !== GLB_MIME) return undefined;
    const known = decoded.get(asset);
    if (known !== undefined) return known;
    const bytes = fromBase64(asset.data);
    if (bytes !== undefined) decoded.set(asset, bytes);
    return bytes;
  };

export interface LibraryScene {
  readonly models: readonly LibraryPlacement[];
  readonly imported: (assetId: string) => Uint8Array | undefined;
}

export const useLibraryScene = (
  model: Model,
  phases: ReadonlySet<Phase> | undefined,
  explode: number | undefined,
): LibraryScene => {
  // Before the views build their materials, which may name the project's own.
  useLayoutEffect(() => {
    setProjectMaterials(model);
  }, [model]);
  const models = useMemo(
    () => libraryPlacements(model, { phases, explode }),
    [model, phases, explode],
  );
  const assets = model.assets;
  const imported = useMemo(() => importedModels(assets), [assets]);
  return { models, imported };
};
