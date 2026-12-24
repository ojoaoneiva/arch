/** The shape of a technical symbol (M3.9); the library is in symbols.ts. */
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { Kit, Placement } from "./symbol-kit.ts";

export type SymbolTone = "blue" | "red" | "black";

export interface SymbolInput extends Placement {
  readonly tone: SymbolTone;
  /** Linear symbols (track, LED strip, profile): their length in millimetres. */
  readonly length?: number | undefined;
  /** Finish tags: the code written inside ("P01"). */
  readonly code?: string | undefined;
}

export interface TechnicalSymbol {
  readonly id: string;
  readonly system: "electrical" | "lighting" | "finish";
  /** Placed on a wall face, pointing into the room. */
  readonly onWall: boolean;
  /** Where its label (circuit) goes, in the local frame. */
  readonly label: { readonly x: number; readonly y: number };
  readonly draw: (k: Kit, input: SymbolInput) => readonly DrawingPrimitive[];
}
