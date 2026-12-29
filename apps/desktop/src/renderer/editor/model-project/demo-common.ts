/**
 * What the library's demonstration scenes share (M8): a rectangle of walls, windows and doors
 * on its sides, slabs, library objects and saved 3D views, built as snapshot elements like the
 * model project (fixed ids: a scene opens the same every time).
 */
import {
  DEFAULT_DOOR,
  DEFAULT_LIBRARY_OBJECT,
  DEFAULT_VIEW_SCALE,
  DEFAULT_WINDOW,
  WALL_TYPE_MASONRY_15,
  type LibraryObjectProps,
  type ModelSnapshot,
  type Scene3d,
} from "@grafita/core";
import { add, point, type Builder } from "./model-builder.ts";

/** x0, y0, x1, y1 of a rectangle, in mm, on the wall axes. */
export type Rect = readonly [number, number, number, number];

export interface Walls {
  readonly south: string;
  readonly east: string;
  readonly north: string;
  readonly west: string;
}

/** The four walls, counter-clockwise from the south: south, east, north, west. */
export const box = (b: Builder, [x0, y0, x1, y1]: Rect, height: number, level: string): Walls => {
  const wall = (ax: number, ay: number, bx: number, by: number): string =>
    add(
      b,
      "wall",
      {
        start: point(ax, ay),
        end: point(bx, by),
        typeId: WALL_TYPE_MASONRY_15,
        height,
        baseOffset: 0,
        alignment: "center",
      },
      level,
    );
  return {
    south: wall(x0, y0, x1, y0),
    east: wall(x1, y0, x1, y1),
    north: wall(x1, y1, x0, y1),
    west: wall(x0, y1, x0, y0),
  };
};

interface Opening {
  readonly hostId: string;
  /** From the wall's start to the opening's centre. */
  readonly at: number;
  readonly width: number;
  readonly height?: number;
  readonly sill?: number;
  readonly side?: "left" | "right";
}

export const windowIn = (b: Builder, o: Opening, level: string): void => {
  add(
    b,
    "window",
    {
      ...DEFAULT_WINDOW,
      hostId: o.hostId,
      position: o.at,
      width: o.width,
      height: o.height ?? DEFAULT_WINDOW.height,
      sill: o.sill ?? DEFAULT_WINDOW.sill,
    },
    level,
  );
};

export const doorIn = (b: Builder, o: Opening, level: string): void => {
  add(
    b,
    "door",
    { ...DEFAULT_DOOR, hostId: o.hostId, position: o.at, width: o.width, side: o.side ?? "left" },
    level,
  );
};

/** A slab over a rectangle grown by `out` mm (to the walls' outer faces), its top at `top`. */
export const slab = (
  b: Builder,
  level: string,
  [x0, y0, x1, y1]: Rect,
  { top, out = 75 }: { readonly top: number; readonly out?: number },
): void => {
  const ring = [
    point(x0 - out, y0 - out),
    point(x1 + out, y0 - out),
    point(x1 + out, y1 + out),
    point(x0 - out, y1 + out),
  ];
  add(b, "slab", { boundary: ring, thickness: 150, offset: top }, level);
};

export type Placement = Partial<Omit<LibraryObjectProps, "model" | "position">>;

/** Places models of the content library on a level: `at(model, [x, y], more)`. */
export const placer =
  (b: Builder, level: string) =>
  (model: string, [x, y]: readonly [number, number], more: Placement = {}): void => {
    add(
      b,
      "library-object",
      { ...DEFAULT_LIBRARY_OBJECT, model, position: point(x, y), ...more },
      level,
    );
  };

type View = ModelSnapshot["views"][number];

/** A saved 3D view in the realistic style. */
export const realisticView = (
  id: string,
  level: string,
  name: string,
  scene: Pick<Scene3d, "eye" | "target"> & Partial<Scene3d>,
): View => ({
  id,
  name,
  levelId: level,
  template: "general",
  style: "technical",
  scale: DEFAULT_VIEW_SCALE,
  hidden: [],
  kind: "3d",
  scene: { projection: "perspective", style: "realistic", sun: true, month: 9, hour: 15, ...scene },
});
