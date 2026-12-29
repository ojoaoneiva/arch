/**
 * Entourage (M10.27, ADR-074): people drawn as flat figures that give a view its scale. They
 * are part of the drawing, not of the building: never in quantities, shown only by the
 * illustrated styles unless a view asks for them. The model keeps which figure and where it
 * stands; its silhouette from the side, from above and in 3D is derived (rule 3).
 */
import { z } from "zod";
import type { ViewId } from "../ids.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "../elements/plan-geometry.ts";
import { transformPlacement } from "./furniture.ts";

export const ENTOURAGE = "entourage";

export const ENTOURAGE_FIGURES = [
  "standing",
  "waiting",
  "walking",
  "strolling",
  "sitting",
  "phone",
  "pair",
  "child",
] as const;
export type EntourageFigure = (typeof ENTOURAGE_FIGURES)[number];

export interface EntourageProps {
  readonly figure: EntourageFigure;
  readonly position: Vec2;
  /** Where the person faces, seen from above. */
  readonly rotation: number;
  readonly mirrored: boolean;
  /** Feet above the level, in mm (on a stair, a deck). */
  readonly elevation: number;
  readonly scale: number;
  /** Shown only in this view; in every view that shows people when absent. */
  readonly onlyView?: ViewId | undefined;
}

export const DEFAULT_ENTOURAGE: Omit<EntourageProps, "position"> = {
  figure: "standing",
  rotation: 0,
  mirrored: false,
  elevation: 0,
  scale: 1,
};

export const entourageSchema = z.object({
  figure: z.enum(ENTOURAGE_FIGURES),
  position: pointSchema,
  rotation: angleSchema,
  mirrored: z.boolean(),
  elevation: z.number().min(-100_000).max(100_000),
  scale: z.number().min(0.2).max(3),
  onlyView: z
    .uuid()
    .transform((v) => v as ViewId)
    .optional(),
});

export const entourageDefinition: ElementDefinition = {
  kind: ENTOURAGE,
  heightProp: "elevation",
  schema: entourageSchema,
  transform: (props, m) =>
    transformPlacement(props as unknown as EntourageProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
