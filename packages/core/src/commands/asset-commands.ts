/**
 * Files kept in the project (M1.7, base images). Adding one is a Command like any edit, so an
 * imported image leaves with undo. Assets stay when their image is deleted: undo may need them.
 */
import type { AssetId } from "../ids.ts";
import { withEntry, withoutEntry, type ImageAsset } from "../model/model.ts";
import { assetSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";

export const putAsset = (asset: ImageAsset): Command => ({
  type: "asset.put",
  apply: (model) => {
    const parsed = assetSchema.safeParse(asset);
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    const before = model.assets.get(asset.id);
    return ok({
      model: { ...model, assets: withEntry(model.assets, asset.id, parsed.data) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeAsset(asset.id) : putAsset(before),
    });
  },
});

const removeAsset = (id: AssetId): Command => ({
  type: "asset.remove",
  apply: (model) => {
    const existing = model.assets.get(id);
    if (existing === undefined) return err({ code: "asset-not-found", id });
    return ok({
      model: { ...model, assets: withoutEntry(model.assets, id) },
      changes: emptyChanges(),
      inverse: putAsset(existing),
    });
  },
});
