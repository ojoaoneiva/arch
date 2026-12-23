/**
 * What new building elements start with: the last wall type, height and alignment used and the
 * furniture family being placed. Interface state, kept by the session (rule 1).
 */
import {
  DEFAULT_WALL_HEIGHT,
  WALL_TYPE_MASONRY_15,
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
}

export const INITIAL_DEFAULTS: BimDefaults = {
  wallTypeId: WALL_TYPE_MASONRY_15,
  wallHeight: DEFAULT_WALL_HEIGHT,
  wallAlignment: "center",
  family: "sofa",
  joinery: "kitchen-base",
  electricalSymbol: "outlet-mid",
  lightingSymbol: "spot-round",
};
