/**
 * Places an imported SketchUp model (M4.11) as one undoable step: its triangles become a mesh
 * asset and an imported 3D object shows it where it was drawn in the file. The reply is checked
 * again here (SEC-13): the renderer trusts no payload.
 */
import {
  addPlanElement,
  encodeMesh,
  MESH_MIME,
  newAssetId,
  OBJECT3D,
  putAsset,
  transaction,
  vec2,
  type Command,
  type LevelId,
  type Object3dProps,
} from "@grafita/core";
import { skpImportSchema } from "@grafita/interop";

/** Undefined when the reply is not a valid import. */
export const placeSkp = (levelId: LevelId, reply: unknown, name: string): Command | undefined => {
  const parsed = skpImportSchema.safeParse(reply);
  if (!parsed.success) return undefined;
  const { groups, outline, height, origin } = parsed.data;
  const assetId = newAssetId();
  const props: Object3dProps = {
    name,
    assetId,
    position: vec2(origin.x, origin.y),
    rotation: 0,
    mirrored: false,
    elevation: origin.z,
    outline: outline.map((p) => vec2(p.x, p.y)),
    height,
  };
  return transaction("import-skp", [
    putAsset({ id: assetId, mime: MESH_MIME, data: encodeMesh(groups) }),
    addPlanElement(levelId, OBJECT3D, props),
  ]);
};
