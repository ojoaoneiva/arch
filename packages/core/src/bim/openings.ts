/**
 * Doors and windows (M2.3): hosted by a wall (doc 04 principle 5). They store where they sit
 * along the host's axis, not plan coordinates, so they follow the wall when it moves.
 *
 * - `position`: distance from the wall's start to the opening's centre, along the axis;
 * - `side`: the face, left or right of the wall direction, the leaves open towards;
 * - `hinge`: the jamb the leaf turns on, the one nearer the wall's start or its end.
 */
import { z } from "zod";
import type { ElementId } from "../ids.ts";
import type { ElementDefinition, References } from "../registry/registry.ts";
import { mirrors, type Affine2 } from "../transform2.ts";
import { materialIdSchema } from "./paint.ts";
import { WALL, WALL_MAX_HEIGHT } from "./wall.ts";
import { COORDINATE_LIMIT_MM } from "../elements/plan-geometry.ts";

export const DOOR = "door";
export const WINDOW = "window";
/** A plain opening in a wall (vão, M5.2): a gap with no frame, from its sill up. */
export const WALL_OPENING = "opening";

export const DOOR_OPERATIONS = ["single", "double", "sliding", "pivot", "opening"] as const;
export const WINDOW_OPERATIONS = ["fixed", "casement", "sliding", "awning", "pivot"] as const;
export const OPENING_SIDES = ["left", "right"] as const;
export const HINGES = ["start", "end"] as const;
export const OPENING_MAX_LEAVES = 8;

export type DoorOperation = (typeof DOOR_OPERATIONS)[number];
export type WindowOperation = (typeof WINDOW_OPERATIONS)[number];
export type OpeningSide = (typeof OPENING_SIDES)[number];
export type Hinge = (typeof HINGES)[number];

interface OpeningProps {
  readonly hostId: ElementId;
  readonly position: number;
  readonly width: number;
  readonly height: number;
  readonly side: OpeningSide;
  readonly hinge: Hinge;
}

export interface DoorProps extends OpeningProps {
  readonly operation: DoorOperation;
  /** The material of the leaf (M10.12). */
  readonly finish?: string | undefined;
}

/** One leaf of a configured window (M5B.17): how it opens and, when fixed, its width in mm. */
export interface WindowPanel {
  readonly operation: WindowOperation;
  /** Absent: the leaf shares what the fixed widths leave. */
  readonly width?: number | undefined;
}

/** A band across the top of the window (bandeira), `height` mm tall. */
export interface WindowTransom {
  readonly height: number;
  readonly operation: WindowOperation;
}

export interface WindowProps extends OpeningProps {
  readonly operation: WindowOperation;
  /** Height of the sill above the wall base. */
  readonly sill: number;
  readonly leaves: number;
  /** The leaves one by one (configurator); absent: `leaves` equal leaves of `operation`. */
  readonly panels?: readonly WindowPanel[] | undefined;
  readonly transom?: WindowTransom | undefined;
  /** The material of the frame (M10.12). */
  readonly finish?: string | undefined;
}

const openingShape = {
  hostId: z.uuid().transform((v) => v as ElementId),
  position: z
    .number()
    .min(0)
    .max(2 * COORDINATE_LIMIT_MM),
  width: z.number().positive().max(100_000),
  height: z.number().positive().max(WALL_MAX_HEIGHT),
  side: z.enum(OPENING_SIDES),
  hinge: z.enum(HINGES),
};

/** A vão: no leaves; `sill` lifts it above the wall base (a pass-through). */
export interface WallOpeningProps extends OpeningProps {
  readonly sill: number;
}

export const doorSchema = z.object({
  ...openingShape,
  operation: z.enum(DOOR_OPERATIONS),
  finish: materialIdSchema.optional(),
});

export const windowSchema = z.object({
  ...openingShape,
  operation: z.enum(WINDOW_OPERATIONS),
  sill: z.number().min(0).max(WALL_MAX_HEIGHT),
  leaves: z.int().min(1).max(OPENING_MAX_LEAVES),
  panels: z
    .array(
      z.object({
        operation: z.enum(WINDOW_OPERATIONS),
        width: z.number().positive().max(100_000).optional(),
      }),
    )
    .min(1)
    .max(OPENING_MAX_LEAVES)
    .optional(),
  transom: z
    .object({
      height: z.number().positive().max(WALL_MAX_HEIGHT),
      operation: z.enum(WINDOW_OPERATIONS),
    })
    .optional(),
  finish: materialIdSchema.optional(),
});

export const wallOpeningSchema = z.object({
  ...openingShape,
  sill: z.number().min(0).max(WALL_MAX_HEIGHT),
});

const SIDE_MIRROR: Readonly<Record<OpeningSide, OpeningSide>> = { left: "right", right: "left" };

type Props = Readonly<Record<string, unknown>>;

const hostedBy = (props: Props): References => ({
  elements: [{ id: (props as unknown as OpeningProps).hostId, kinds: [WALL] }],
  types: [],
});

/** The opening moves with its wall; a mirror turns the leaves to the other face. */
const transformOpening = (props: Props, m: Affine2): Props => {
  const side = (props as unknown as OpeningProps).side;
  return mirrors(m) ? { ...props, side: SIDE_MIRROR[side] } : props;
};

export const doorDefinition: ElementDefinition = {
  kind: DOOR,
  schema: doorSchema,
  transform: transformOpening,
  references: hostedBy,
};

export const windowDefinition: ElementDefinition = {
  kind: WINDOW,
  heightProp: "sill",
  schema: windowSchema,
  transform: transformOpening,
  references: hostedBy,
};

export const wallOpeningDefinition: ElementDefinition = {
  kind: WALL_OPENING,
  heightProp: "sill",
  schema: wallOpeningSchema,
  transform: transformOpening,
  references: hostedBy,
};

/** Doc 07 defaults: an 80 × 210 door and a 120 × 120 window with a 1.00 m sill. */
export const DEFAULT_DOOR: Omit<DoorProps, "hostId" | "position"> = {
  width: 800,
  height: 2100,
  side: "left",
  hinge: "start",
  operation: "single",
};

export const DEFAULT_WINDOW: Omit<WindowProps, "hostId" | "position"> = {
  width: 1200,
  height: 1200,
  sill: 1000,
  side: "left",
  hinge: "start",
  operation: "sliding",
  leaves: 2,
};

export const DEFAULT_WALL_OPENING: Omit<WallOpeningProps, "hostId" | "position"> = {
  width: 900,
  height: 2100,
  sill: 0,
  side: "left",
  hinge: "start",
};

/** Kinds hosted by a wall, which leave a gap in it. */
export const HOSTED_KINDS: ReadonlySet<string> = new Set([DOOR, WINDOW, WALL_OPENING]);
