/**
 * "Salvar cópia limpa" (M4.8, SEC-05): the model as it is sent to someone else. The file gets
 * no version history (it is a new project), and assets nothing points at any more (an image
 * that was deleted, an old logo) are dropped so they do not travel with it. What the user drew,
 * named or typed into the title block stays: that is the content being shared. Comments
 * (M5.10) are the office's working notes and are left out.
 */
import { COMMENT } from "../elements/markers.ts";
import type { AssetId } from "../ids.ts";
import type { Model } from "./model.ts";

const referenced = (model: Model): ReadonlySet<AssetId> => {
  const ids = new Set<AssetId>();
  for (const element of model.elements.values()) {
    const id = element.props["assetId"];
    if (typeof id === "string") ids.add(id as AssetId);
  }
  const logo = model.project.info?.logo;
  if (logo !== undefined) ids.add(logo);
  return ids;
};

export const cleanCopy = (source: Model): Model => {
  const model: Model = {
    ...source,
    elements: new Map([...source.elements].filter(([, element]) => element.kind !== COMMENT)),
  };
  const keep = referenced(model);
  return {
    ...model,
    assets: new Map([...model.assets].filter(([id]) => keep.has(id))),
  };
};
