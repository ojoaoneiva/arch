/**
 * Places an imported base image (M1.7) as one undoable step: the bytes become a project asset
 * and an image element shows it. Until calibrated, each pixel is MM_PER_IMAGE_PIXEL mm (a scan
 * of a house plan then lands at a plausible size); Calibrar sets the real scale.
 */
import {
  addPlanElement,
  IMAGE,
  newAssetId,
  putAsset,
  transaction,
  vec2,
  type Command,
  type ImageFile,
  type ImageProps,
  type LevelId,
  type Vec2,
} from "@grafita/core";
import { imageSize } from "@grafita/interop";

export const MM_PER_IMAGE_PIXEL = 10;

export const bytesOfBase64 = (base64: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** Undefined when the header is not a PNG/JPEG within the size limits. */
export const placeImage = (
  levelId: LevelId,
  file: ImageFile,
  at: Vec2 = vec2(0, 0),
): Command | undefined => {
  const size = imageSize(bytesOfBase64(file.data));
  if (size === undefined) return undefined;
  const assetId = newAssetId();
  const props: ImageProps = {
    assetId,
    position: at,
    width: size.width * MM_PER_IMAGE_PIXEL,
    height: size.height * MM_PER_IMAGE_PIXEL,
    rotation: 0,
    mirrored: false,
  };
  return transaction("import-image", [
    putAsset({ id: assetId, mime: file.mime, data: file.data }),
    addPlanElement(levelId, IMAGE, props),
  ]);
};
