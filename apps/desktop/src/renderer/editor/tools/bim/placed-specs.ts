/**
 * The elements of the V1 tools that are placed by points (M5.2, M5.11): what each tool creates
 * and how it is placed. `point`: one click. `direction`: a click, then where it faces (the
 * stair climbs that way). `line`: a start and an end (the ramp's centre line, upwards).
 */
import {
  COLUMN,
  DEFAULT_ELEVATOR,
  DEFAULT_VEGETATION,
  DEFAULT_RAILING,
  ELEVATOR,
  FOUNDATION,
  RAILING,
  RAMP,
  STAIR,
  VEGETATION,
} from "@grafita/core";

export type Gesture = "point" | "direction" | "line";

export interface PlacedSpec {
  readonly kind: string;
  readonly gesture: Gesture;
  readonly props: Readonly<Record<string, unknown>>;
  /** Hint keys: before the first click, then before the second. */
  readonly hints: readonly [string, string];
}

const column = (shape: "rectangle" | "circle", width: number, depth: number): PlacedSpec => ({
  kind: COLUMN,
  gesture: "point",
  props: { shape, width, depth, height: 2800, baseOffset: 0, material: "concrete", rotation: 0 },
  hints: ["hint.placePoint", "hint.placePoint"],
});

export const PLACED: Readonly<Record<string, PlacedSpec>> = {
  pillar: column("rectangle", 200, 300),
  column: column("circle", 300, 300),
  foundation: {
    kind: FOUNDATION,
    gesture: "point",
    props: { width: 1000, depth: 1000, thickness: 400, top: -500, rotation: 0 },
    hints: ["hint.placePoint", "hint.placePoint"],
  },
  stair: {
    kind: STAIR,
    gesture: "direction",
    props: {
      shape: "straight",
      turn: "left",
      width: 1000,
      risers: 16,
      riserHeight: 175,
      tread: 280,
    },
    hints: ["hint.stairStart", "hint.stairDirection"],
  },
  ramp: {
    kind: RAMP,
    gesture: "line",
    props: { width: 1200, rise: 500 },
    hints: ["hint.rampStart", "hint.rampEnd"],
  },
  railing: {
    kind: RAILING,
    gesture: "line",
    props: { ...DEFAULT_RAILING },
    hints: ["hint.railingStart", "hint.railingEnd"],
  },
  elevator: {
    kind: ELEVATOR,
    gesture: "point",
    props: { ...DEFAULT_ELEVATOR },
    hints: ["hint.placePoint", "hint.placePoint"],
  },
  /** A tree or bush (M5C.17); the species and sizes are changed in Properties. */
  vegetation: {
    kind: VEGETATION,
    gesture: "point",
    props: { ...DEFAULT_VEGETATION },
    hints: ["hint.placePoint", "hint.placePoint"],
  },
};
