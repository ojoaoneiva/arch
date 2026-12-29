/**
 * Parametric joinery (M4.1, M4.2, doc 07): a cabinet run made of modules side by side. The core
 * stores the run's sizes and each module's contents; the panels (sides, top, shelves, doors...)
 * are generated in the views package, so plan, 3D, elevation and cut list always agree.
 *
 * Local frame like furniture: origin at the back left corner on the floor (or at `elevation`
 * for wall cabinets), x along the width, front towards +y, z up. Placed like a block insert:
 * mirror across the local x axis, rotate, move.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "../elements/plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";
import { transformPlacement } from "./furniture.ts";

export const JOINERY = "joinery";
export const JOINERY_MAX_MODULES = 30;
export const DOOR_KINDS = ["none", "hinged", "sliding", "lift"] as const;
export type JoineryDoor = (typeof DOOR_KINDS)[number];

export interface JoineryModule {
  /** Outer width of the module, in millimetres. */
  readonly width: number;
  readonly shelves: number;
  /** Drawers fill the module from the bottom up, each `drawerHeight` tall. */
  readonly drawers: number;
  readonly doors: JoineryDoor;
  /** One or two leaves (hinged) or panels (sliding). */
  readonly leaves: number;
}

export interface JoineryProps {
  readonly name: string;
  readonly position: Vec2;
  readonly rotation: number;
  readonly mirrored: boolean;
  /** Height of the base above the level: 0 for base units, ~1500 for wall units. */
  readonly elevation: number;
  readonly height: number;
  readonly depth: number;
  /** Board thickness (chapa), usually 15, 18 or 25 mm. */
  readonly thickness: number;
  /** Back panel thickness; 0 for none. */
  readonly back: number;
  /** Recessed plinth (rodapé) height; 0 for none. */
  readonly plinth: number;
  readonly drawerHeight: number;
  /** Material id of the boards ("mdf-white", "oak"...). */
  readonly material: string;
  readonly modules: readonly JoineryModule[];
}

const size = (min: number, max: number): z.ZodNumber => z.number().min(min).max(max);

export const joineryModuleSchema = z.object({
  width: size(100, 3000),
  shelves: z.number().int().min(0).max(20),
  drawers: z.number().int().min(0).max(10),
  doors: z.enum(DOOR_KINDS),
  leaves: z.number().int().min(1).max(2),
});

export const joinerySchema = z
  .object({
    name: plainText(100),
    position: pointSchema,
    rotation: angleSchema,
    mirrored: z.boolean(),
    elevation: size(-10_000, 10_000),
    height: size(100, 4000),
    depth: size(100, 1500),
    thickness: size(6, 50),
    back: size(0, 25),
    plinth: size(0, 300),
    drawerHeight: size(80, 600),
    material: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
    modules: z.array(joineryModuleSchema).min(1).max(JOINERY_MAX_MODULES).readonly(),
  })
  .refine((p) => p.plinth + 2 * p.thickness < p.height, { error: "too-low" })
  .refine((p) => p.modules.every((m) => m.drawers * p.drawerHeight <= p.height - p.plinth), {
    error: "drawers-too-tall",
  });

/** Total width of the run: the sum of its modules. */
export const joineryWidth = (p: Pick<JoineryProps, "modules">): number =>
  p.modules.reduce((sum, m) => sum + m.width, 0);

/**
 * Modules scaled so the run is `width` wide (ajuste de largura): each keeps its share, rounded
 * to whole millimetres, and the last one takes the rounding difference.
 */
export const fitModules = (
  modules: readonly JoineryModule[],
  width: number,
): readonly JoineryModule[] => {
  const total = joineryWidth({ modules });
  const scaled = modules.map((m) => ({ ...m, width: Math.round((m.width * width) / total) }));
  const rest = width - joineryWidth({ modules: scaled });
  const last = scaled.at(-1);
  return last === undefined ? scaled : scaled.with(-1, { ...last, width: last.width + rest });
};

export const DEFAULT_JOINERY_MODULE: JoineryModule = {
  width: 600,
  shelves: 1,
  drawers: 0,
  doors: "hinged",
  leaves: 1,
};

export const joineryDefinition: ElementDefinition = {
  kind: JOINERY,
  heightProp: "elevation",
  schema: joinerySchema,
  transform: (props, m) =>
    transformPlacement(props as unknown as JoineryProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
