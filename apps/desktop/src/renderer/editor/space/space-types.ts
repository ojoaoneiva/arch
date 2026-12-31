/** What the 3D view hands to the session, and what the session tells it to show (ADR-068). */
import type { Command, ElementId, LevelId, Vec3 } from "@grafita/core";
import type { Hit3d, Ray3d } from "@grafita/render3d";
import type { DrawingPrimitive, Solid, SolidFilter } from "@grafita/views";
import { NO_BLOCKS, type Blocks } from "./blocks.ts";

export interface SpaceEvent {
  readonly ray: Ray3d;
  readonly hit: Hit3d | undefined;
  readonly shift: boolean;
  readonly alt: boolean;
}

export type Axis = "x" | "y" | "z";
export type SpaceCursor = "grab" | "move" | "crosshair" | "bucket";

/** The level a 3D gesture works on, with its plan for snapping and picking. */
export interface SpacePlace {
  readonly levelId: LevelId;
  readonly primitives: readonly DrawingPrimitive[];
  readonly pickable: readonly DrawingPrimitive[];
  /** The plan open beside the 3D view shows another level: the preview stays off it. */
  readonly elsewhere: boolean;
  /** The element the ray met, which a tool takes instead of the nearest line of the plan. */
  readonly under?: ElementId | undefined;
}

export interface SpaceGuide {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly axis: Axis | undefined;
}

export interface SpaceHover {
  /** None: the whole level (a pavimento tipo not entered). */
  readonly id: ElementId | undefined;
  readonly level: LevelId | undefined;
}

export interface SpaceGhost {
  readonly command: Command;
  /** Only this copy of a pavimento tipo; every copy when absent. */
  readonly level: LevelId | undefined;
  /** Paint: only the surfaces whose colour changes are shown. */
  readonly paint: boolean;
}

export interface SpaceView {
  readonly blocks: Blocks;
  /** The element under the cursor, on the copy hit. */
  readonly hover: SpaceHover | undefined;
  /** What the next click would do, applied to nothing yet. */
  readonly ghost: SpaceGhost | undefined;
  readonly guide: SpaceGuide | undefined;
  readonly grips: readonly Vec3[];
  /** The dimension being dragged, in the interface's units. */
  readonly readout: string | undefined;
  readonly cursor: SpaceCursor;
  /** A level the interface asked to see alone (M10.20), until the 3D view takes it. */
  readonly asked: LevelId | undefined;
  readonly aim: SpaceAim | undefined;
}

/** The cone of the selected spot (M11.6): from the lamp, along a unit vector. */
export interface SpaceAim {
  readonly from: Vec3;
  readonly toward: Vec3;
  /** The whole angle, in degrees. */
  readonly beam: number;
  /** How long it is drawn; its handle is at the end. */
  readonly reach: number;
}

export const EMPTY_SPACE: SpaceView = {
  blocks: NO_BLOCKS,
  hover: undefined,
  ghost: undefined,
  guide: undefined,
  grips: [],
  aim: undefined,
  readout: undefined,
  cursor: "grab",
  asked: undefined,
};

/** What the 3D view shows, which decides where its copies stand. */
export interface SpaceScene {
  /** The isolated level (M10.20): shown alone, it counts as entered. */
  readonly isolated: LevelId | undefined;
  readonly explode: number | undefined;
}

export interface SpaceActions {
  readonly setScene: (scene: SpaceScene) => void;
  /** Asks the 3D view to show a level alone; undefined once it does. */
  readonly isolate: (level: LevelId | undefined) => void;
  /** The left button pressed; true when it takes something, so the camera must not turn. */
  readonly down: (event: SpaceEvent) => boolean;
  /** The pointer moved; `dragging` once a press that took something left its place. */
  readonly move: (event: SpaceEvent, dragging: boolean) => void;
  /** The button released after a drag of what the press took. */
  readonly drop: (event: SpaceEvent) => void;
  /** Pressed and released in place. */
  readonly click: (event: SpaceEvent) => void;
  /** Two clicks: enters the pavimento tipo or the group. */
  readonly enter: (event: SpaceEvent) => void;
  readonly out: () => void;
  /** An arrow key: locks the move to an axis, or frees it; false when nothing is being moved. */
  readonly lock: (axis: Axis) => boolean;
  /** The right button, pressed and released in place: selects what is under it. */
  readonly pick: (event: SpaceEvent) => void;
  /** One step out of the entered blocks; false when none is entered. */
  readonly leave: () => boolean;
  /** The solids of the preview, for the renderer's overlay. */
  readonly ghostSolids: (filter: SolidFilter) => readonly Solid[];
}
