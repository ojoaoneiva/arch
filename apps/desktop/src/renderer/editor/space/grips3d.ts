/**
 * The grips of the selected element in 3D (M10.9): the ends and the top of a wall, the sides and
 * the head of a door or window, the thickness of a slab, the top of a column. A grip moves along
 * one axis and sets one dimension, through the same commands Properties uses; free faces are
 * not pushed or pulled (M5.12 stays out).
 */
import {
  COLUMN,
  HOSTED_KINDS,
  setElementProps,
  SURFACE_KINDS,
  transaction,
  WALL,
  type ColumnProps,
  type Command,
  type Element,
  type Model,
  type SurfaceProps,
  type Vec2,
  type Vec3,
} from "@grafita/core";
import { wallInfo, wallPoint, type WallInfo } from "@grafita/views";

export interface Grip3d {
  readonly at: Vec3;
  /** The unit direction in which the dimension grows. */
  readonly axis: Vec3;
  readonly value: number;
  readonly set: (value: number) => Command;
}

/** The smallest dimension a grip gives. */
export const GRIP_MIN = 10;
const UP: Vec3 = { x: 0, y: 0, z: 1 };
const DOWN: Vec3 = { x: 0, y: 0, z: -1 };

const flat = (d: Vec2, sign: number): Vec3 => ({ x: d.x * sign, y: d.y * sign, z: 0 });
const at = (p: Vec2, z: number): Vec3 => ({ x: p.x, y: p.y, z });

const withProps = (element: Element, patch: object): Command =>
  setElementProps(element.id, { ...element.props, ...patch });

/** The start moves back by `delta`: positions count from it, so the openings keep their place. */
const stretchStart = (wall: WallInfo, start: Vec2, delta: number): Command =>
  transaction("wall.stretch", [
    withProps(wall.element, { start }),
    ...wall.openings.map(({ element }) =>
      withProps(element, { position: Math.max(0, Number(element.props["position"]) + delta) }),
    ),
  ]);

const wallGrips = (element: Element, model: Model, level: number): Grip3d[] => {
  const wall = wallInfo(model, element);
  if (wall === undefined) return [];
  const { start, end, height, baseOffset } = wall.props;
  const z = level + baseOffset;
  const { dir, length } = wall;
  const from = (p: Vec2, d: number): Vec2 => ({ x: p.x + dir.x * d, y: p.y + dir.y * d });
  return [
    {
      at: at(start, z + height / 2),
      axis: flat(dir, -1),
      value: length,
      set: (v) => stretchStart(wall, from(end, -v), v - length),
    },
    {
      at: at(end, z + height / 2),
      axis: flat(dir, 1),
      value: length,
      set: (v) => withProps(element, { end: from(start, v) }),
    },
    {
      at: at(from(start, length / 2), z + height),
      axis: UP,
      value: height,
      set: (v) => withProps(element, { height: v }),
    },
  ];
};

const openingGrips = (element: Element, model: Model, level: number): Grip3d[] => {
  const host = model.elements.get(String(element.props["hostId"]) as Element["id"]);
  const wall = host === undefined ? undefined : wallInfo(model, host);
  if (wall === undefined) return [];
  const [position, width, height] = ["position", "width", "height"].map((key) =>
    Number(element.props[key]),
  ) as [number, number, number];
  const sill = level + wall.props.baseOffset + Number(element.props["sill"] ?? 0);
  const middle = (wall.left - wall.right) / 2;
  const side = (sign: 1 | -1): Grip3d => ({
    at: at(wallPoint(wall, position + (sign * width) / 2, middle), sill + height / 2),
    axis: flat(wall.dir, sign),
    value: width,
    // The other side stays: the centre moves by half of what the width gains.
    set: (v) => withProps(element, { width: v, position: position + (sign * (v - width)) / 2 }),
  });
  const head: Grip3d = {
    at: at(wallPoint(wall, position, middle), sill + height),
    axis: UP,
    value: height,
    set: (v) => withProps(element, { height: v }),
  };
  return [side(-1), side(1), head];
};

const centerOf = (ring: readonly Vec2[]): Vec2 => ({
  x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length,
  y: ring.reduce((sum, p) => sum + p.y, 0) / ring.length,
});

/** Slabs and floors hang below their offset, ceilings stand on theirs: the free face moves. */
const surfaceGrips = (element: Element, _model: Model, level: number): Grip3d[] => {
  const p = element.props as unknown as SurfaceProps;
  const up = element.kind === "ceiling";
  return [
    {
      at: at(p.boundary[0] ?? centerOf(p.boundary), level + p.offset + (up ? 1 : -1) * p.thickness),
      axis: up ? UP : DOWN,
      value: p.thickness,
      set: (v) => withProps(element, { thickness: v }),
    },
  ];
};

const columnGrips = (element: Element, _model: Model, level: number): Grip3d[] => {
  const p = element.props as unknown as ColumnProps;
  return [
    {
      at: at(p.position, level + p.baseOffset + p.height),
      axis: UP,
      value: p.height,
      set: (v) => withProps(element, { height: v }),
    },
  ];
};

type Builder = (element: Element, model: Model, level: number) => Grip3d[];

const BUILDERS: ReadonlyMap<string, Builder> = new Map<string, Builder>([
  [WALL, wallGrips],
  [COLUMN, columnGrips],
  ...[...HOSTED_KINDS].map((kind): [string, Builder] => [kind, openingGrips]),
  ...SURFACE_KINDS.map((kind): [string, Builder] => [kind, surfaceGrips]),
]);

/** The element's grips on the copy that stands at `level` mm. */
export const grips3d = (model: Model, element: Element, level: number): readonly Grip3d[] =>
  BUILDERS.get(element.kind)?.(element, model, level) ?? [];
