/**
 * Imports into the content library (M8, ADR-063), each one undoable step:
 *
 * - a glTF binary becomes a project asset and a library object that shows it, at the origin of
 *   the level, with the footprint and height the reader worked out (the reply is checked again
 *   here, SEC-13: the renderer trusts no payload);
 * - a picture becomes a material of the project: its colour map, one metre across until the
 *   designer says otherwise, with its average colour for the plan and the flat styles.
 */
import {
  addPlanElement,
  DEFAULT_LIBRARY_OBJECT,
  GLB_MIME,
  IMPORTED_MODEL,
  LIBRARY_OBJECT,
  newAssetId,
  PROJECT_MAX_MATERIALS,
  putAsset,
  transaction,
  updateProject,
  vec2,
  type Command,
  type ImageFile,
  type LevelId,
  type LibraryObjectProps,
  type Model,
  type ProjectMaterial,
} from "@grafita/core";
import { glbImportSchema } from "@grafita/interop";
import { bytesOfBase64 } from "./place-image.ts";

const CHUNK = 0x8000;

/** Base64 of large byte arrays, in chunks (the core's encoder is meant for small ones). */
export const base64Of = (bytes: Uint8Array): string => {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK)
    parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK)));
  return btoa(parts.join(""));
};

/** Undefined when the reply is not a valid import. */
export const placeGlb = (levelId: LevelId, reply: unknown, name: string): Command | undefined => {
  const parsed = glbImportSchema.safeParse(reply);
  if (!parsed.success) return undefined;
  const { data, outline, height } = parsed.data;
  const assetId = newAssetId();
  const props: LibraryObjectProps = {
    ...DEFAULT_LIBRARY_OBJECT,
    model: `${IMPORTED_MODEL}${assetId}`,
    position: vec2(0, 0),
    name,
    outline: outline.map((p) => vec2(p.x, p.y)),
    height,
  };
  return transaction("import-model", [
    putAsset({ id: assetId, mime: GLB_MIME, data: base64Of(data) }),
    addPlanElement(levelId, LIBRARY_OBJECT, props),
  ]);
};

type Rgb = readonly [number, number, number];

/** The picture's average colour (sRGB, 0 to 1), from an 8 × 8 reduction. */
export const averageColour = async (file: ImageFile): Promise<Rgb> => {
  const blob = new Blob([bytesOfBase64(file.data)], { type: file.mime });
  const bitmap = await createImageBitmap(blob, { resizeWidth: 8, resizeHeight: 8 });
  const canvas = new OffscreenCanvas(8, 8);
  const context = canvas.getContext("2d");
  if (context === null) return [0.5, 0.5, 0.5];
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = context.getImageData(0, 0, 8, 8);
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4)
    for (let c = 0; c < 3; c += 1) sum[c] = (sum[c] ?? 0) + (data[i + c] ?? 0);
  const n = (data.length / 4) * 255;
  return [(sum[0] ?? 0) / n, (sum[1] ?? 0) / n, (sum[2] ?? 0) / n];
};

/** The new material's id (`asset:<colour image>`) and the command that adds it; undefined when full. */
export const importMaterial = (
  model: Model,
  file: ImageFile,
  look: { readonly name: string; readonly average: Rgb },
): { readonly id: string; readonly command: Command } | undefined => {
  const materials = model.project.materials ?? [];
  if (materials.length >= PROJECT_MAX_MATERIALS) return undefined;
  const color = newAssetId();
  const material: ProjectMaterial = {
    name: look.name,
    color,
    size: [1, 1],
    roughness: 0.6,
    metalness: 0,
    average: look.average,
  };
  return {
    id: `${IMPORTED_MODEL}${color}`,
    command: transaction("import-material", [
      putAsset({ id: color, mime: file.mime, data: file.data }),
      updateProject({ materials: [...materials, material] }),
    ]),
  };
};
