/**
 * A library object (M8, ADR-062): a 3D model from the content library (a tree, a palm, a sofa,
 * a lamp, a bench) or one imported by the user (a glTF binary kept as a project asset),
 * placed by a point. The model keeps only the choice and the placement: which model and which
 * of its variants, where, turned, mirrored, raised, scaled and the seed of its natural
 * variation (plants differ a little in size, turn and hue). The plan symbol, the simple volume
 * of the working views and the real model of the realistic views are derived (rule 3).
 *
 * `model` is a catalog id, or `asset:<uuid>` for an imported model; an imported model also
 * keeps its name, footprint and height (worked out at import), which a catalog model takes
 * from the catalog. Local frame as an imported object: centred on its footprint, z = 0 at its
 * base; mirror across local x, rotate, scale, move.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "../elements/plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";
import { transformPlacement } from "./furniture.ts";

export const LIBRARY_OBJECT = "library-object";
/** The prefix of an imported model's id: the rest is its asset's uuid. */
export const IMPORTED_MODEL = "asset:";
export const LIBRARY_OUTLINE_MAX = 64;

export interface LibraryObjectProps {
  readonly model: string;
  /** Which of the model's variants (a set's plants, three palms of one species). */
  readonly variant: number;
  readonly position: Vec2;
  readonly rotation: number;
  readonly mirrored: boolean;
  /** Base above the level, in mm (a vase on a table, a lamp on a wall). */
  readonly elevation: number;
  readonly scale: number;
  /** Picks the natural variation of plants; the same seed always gives the same plant. */
  readonly seed: number;
  /** Imported models only: the file's name, footprint (local, mm, CCW) and height (mm). */
  readonly name?: string | undefined;
  readonly outline?: readonly Vec2[] | undefined;
  readonly height?: number | undefined;
}

export const DEFAULT_LIBRARY_OBJECT: Omit<LibraryObjectProps, "model" | "position"> = {
  variant: 0,
  rotation: 0,
  mirrored: false,
  elevation: 0,
  scale: 1,
  seed: 1,
};

const modelId = z
  .string()
  .max(48)
  .regex(/^(?:[a-z0-9][a-z0-9-]{0,47}|asset:[0-9a-f-]{36})$/);

export const libraryObjectSchema = z.object({
  model: modelId,
  variant: z.number().int().min(0).max(15),
  position: pointSchema,
  rotation: angleSchema,
  mirrored: z.boolean(),
  elevation: z.number().min(-100_000).max(100_000),
  scale: z.number().min(0.05).max(20),
  seed: z.number().int().min(0).max(1_000_000),
  name: plainText(100).optional(),
  outline: z.array(pointSchema).min(3).max(LIBRARY_OUTLINE_MAX).readonly().optional(),
  height: z.number().positive().max(1_000_000).optional(),
});

/** The asset id of an imported model, or undefined for a catalog model. */
export const importedAsset = (model: string): string | undefined =>
  model.startsWith(IMPORTED_MODEL) ? model.slice(IMPORTED_MODEL.length) : undefined;

export const libraryObjectDefinition: ElementDefinition = {
  kind: LIBRARY_OBJECT,
  heightProp: "elevation",
  schema: libraryObjectSchema,
  transform: (props, m) =>
    transformPlacement(props as unknown as LibraryObjectProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
