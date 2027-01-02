/**
 * What new building elements start with: the last wall type, height and alignment used and the
 * furniture family being placed. Interface state, kept by the session (rule 1).
 */
import {
  DEFAULT_DOOR,
  DEFAULT_WINDOW,
  DEFAULT_WALL_HEIGHT,
  WALL_TYPE_MASONRY_15,
  type EntourageFigure,
  type TypeId,
  type WallAlignment,
} from "@grafita/core";

export interface BimDefaults {
  readonly wallTypeId: TypeId;
  readonly wallHeight: number;
  readonly wallAlignment: WallAlignment;
  readonly family: string;
  /** Library preset of the next joinery run (M4.5). */
  readonly joinery: string;
  /** Symbol of the next electrical point and luminaire (M3.8). */
  readonly electricalSymbol: string;
  readonly lightingSymbol: string;
  /** Symbol of the Símbolos tool (M5B.16), any system. */
  readonly symbol: string;
  /** Finish of the Materiais tool (M5B.21), from the library. */
  readonly material: string;
  /** Where Materiais lays it (M8): by the material's kind, or on the floor, walls or ceiling. */
  readonly materialSurface: MaterialSurface;
  /** The content library's model the Biblioteca tool places next, and how (M8). */
  readonly library: LibraryDefaults;
  /** What the Figuras tool places next: a plant's variant (M9) or a person (M10.27). */
  readonly figure: FigureDefaults;
  /** Size and kind of the next door and window, set in Properties before placing (M5B). */
  readonly door: DoorDefaults;
  readonly window: WindowDefaults;
  /** What Properties set for the next element of the V1 tools, by tool id (M5). */
  readonly placed: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

export type MaterialSurface = "auto" | "floor" | "wall" | "ceiling";

export interface LibraryDefaults {
  readonly model: string;
  readonly variant: number;
  readonly scale: number;
  /** Plants set down per click (library-spread.ts); objects always one. */
  readonly spread: number;
}

export interface FigureDefaults {
  readonly model: string;
  readonly variant: number;
  /** A person instead of the plant (M10.27). */
  readonly person?: EntourageFigure | undefined;
  /** A light instead (M11.6): the symbol of a luminaire. */
  readonly light?: string | undefined;
}

export type DoorDefaults = Pick<typeof DEFAULT_DOOR, "width" | "height" | "operation">;
export type WindowDefaults = Pick<
  typeof DEFAULT_WINDOW,
  "width" | "height" | "sill" | "operation" | "leaves"
>;

export const INITIAL_DEFAULTS: BimDefaults = {
  wallTypeId: WALL_TYPE_MASONRY_15,
  wallHeight: DEFAULT_WALL_HEIGHT,
  wallAlignment: "center",
  family: "sofa",
  joinery: "kitchen-base",
  electricalSymbol: "outlet-mid",
  symbol: "outlet-mid",
  material: "wood-herringbone",
  materialSurface: "auto",
  library: { model: "coconut-palm", variant: 0, scale: 1, spread: 1 },
  figure: { model: "coconut-palm", variant: 0 },
  lightingSymbol: "spot-round",
  door: {
    width: DEFAULT_DOOR.width,
    height: DEFAULT_DOOR.height,
    operation: DEFAULT_DOOR.operation,
  },
  window: {
    width: DEFAULT_WINDOW.width,
    height: DEFAULT_WINDOW.height,
    sill: DEFAULT_WINDOW.sill,
    operation: DEFAULT_WINDOW.operation,
    leaves: DEFAULT_WINDOW.leaves,
  },
  placed: {},
};
