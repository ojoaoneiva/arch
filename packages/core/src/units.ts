/**
 * Internal units (CLAUDE.md rule 7): millimetres, radians, Z up.
 * Conversion to display units happens only in the UI layer.
 */
import type { Brand } from "./ids.ts";

export type Millimeters = Brand<number, "Millimeters">;
export type Radians = Brand<number, "Radians">;

/** Global geometric tolerance in millimetres, used by every comparison. */
export const TOLERANCE_MM = 0.01;

export const mm = (value: number): Millimeters => value as Millimeters;
export const rad = (value: number): Radians => value as Radians;
export const degToRad = (degrees: number): Radians => rad((degrees * Math.PI) / 180);

/**
 * True when two lengths differ by no more than the tolerance.
 * A relative epsilon absorbs binary rounding (100 + 0.01 - 100 is 0.010000000000005).
 */
export const nearlyEqual = (a: number, b: number, tolerance: number = TOLERANCE_MM): boolean =>
  Math.abs(a - b) <= tolerance + Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)) * 4;
