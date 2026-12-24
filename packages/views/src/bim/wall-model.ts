/**
 * The walls of a level as geometry sees them (M2.2): axis, faces from the wall type and the
 * alignment, the joined shape and the openings each wall hosts. Derived once per model and
 * level and cached: the model is immutable, so a new model is the only reason to recompute.
 */
import {
  HOSTED_KINDS,
  WALL,
  wallLayers,
  wallThickness,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type Vec2,
  type WallProps,
  type WallTypeProps,
} from "@grafita/core";
import { layoutWalls, type Interval, type WallShape } from "@grafita/geometry";

export interface HostedOpening {
  readonly element: Element;
  /** Stretch of the axis the opening takes, clamped to the wall. */
  readonly span: Interval;
}

export interface WallInfo {
  readonly element: Element;
  readonly props: WallProps;
  readonly layers: WallTypeProps["layers"];
  readonly thickness: number;
  readonly left: number;
  readonly right: number;
  readonly dir: Vec2;
  readonly length: number;
  readonly shape: WallShape;
  readonly openings: readonly HostedOpening[];
}

const FALLBACK_LAYERS: WallTypeProps["layers"] = [{ material: "generic", thickness: 150 }];

const faces = (props: WallProps, thickness: number): { left: number; right: number } => {
  if (props.alignment === "left") return { left: 0, right: thickness };
  if (props.alignment === "right") return { left: thickness, right: 0 };
  return { left: thickness / 2, right: thickness / 2 };
};

const openingSpan = (opening: Element, length: number): Interval => {
  const position = Number(opening.props["position"]);
  const half = Number(opening.props["width"]) / 2;
  return { from: Math.max(0, position - half), to: Math.min(length, position + half) };
};

const hostedBy = (model: Model, levelId: LevelId): Map<string, Element[]> => {
  const byHost = new Map<string, Element[]>();
  for (const element of model.elements.values()) {
    if (element.levelId !== levelId || !HOSTED_KINDS.has(element.kind)) continue;
    const host = String(element.props["hostId"]);
    byHost.set(host, [...(byHost.get(host) ?? []), element]);
  }
  return byHost;
};

const describe = (model: Model, levelId: LevelId): ReadonlyMap<ElementId, WallInfo> => {
  const walls = [...model.elements.values()].filter(
    (e) => e.levelId === levelId && e.kind === WALL,
  );
  const base = walls.map((element) => {
    const props = element.props as unknown as WallProps;
    const type = model.types.get(props.typeId)?.props as WallTypeProps | undefined;
    const layers = wallLayers(props, type) ?? FALLBACK_LAYERS;
    const thickness = wallThickness({ layers });
    const v = { x: props.end.x - props.start.x, y: props.end.y - props.start.y };
    const length = Math.hypot(v.x, v.y);
    const dir = { x: v.x / length, y: v.y / length };
    return { element, props, layers, thickness, ...faces(props, thickness), dir, length };
  });
  const shapes = layoutWalls(
    base.map((w) => ({
      id: w.element.id,
      start: w.props.start,
      end: w.props.end,
      left: w.left,
      right: w.right,
    })),
  );
  const hosted = hostedBy(model, levelId);
  return new Map(
    base.map((w) => {
      const openings = (hosted.get(w.element.id) ?? [])
        .map((element) => ({ element, span: openingSpan(element, w.length) }))
        .filter((o) => o.span.to > o.span.from)
        .sort((a, b) => a.span.from - b.span.from);
      const info: WallInfo = { ...w, shape: shapes.get(w.element.id) as WallShape, openings };
      return [w.element.id, info] as const;
    }),
  );
};

const cache = new WeakMap<Model, Map<LevelId, ReadonlyMap<ElementId, WallInfo>>>();

/** Every wall of the level, joined, with its openings. */
export const levelWalls = (model: Model, levelId: LevelId): ReadonlyMap<ElementId, WallInfo> => {
  let byLevel = cache.get(model);
  if (byLevel === undefined) {
    byLevel = new Map();
    cache.set(model, byLevel);
  }
  const known = byLevel.get(levelId);
  if (known !== undefined) return known;
  const walls = describe(model, levelId);
  byLevel.set(levelId, walls);
  return walls;
};

/** The wall an element is, or hosts it, with its derived geometry. */
export const wallInfo = (model: Model, wall: Element): WallInfo | undefined =>
  levelWalls(model, wall.levelId).get(wall.id);

/** Solid stretches of the wall between its openings. */
export const solidSpans = (info: WallInfo): readonly Interval[] => {
  const spans: Interval[] = [];
  let from = -Infinity;
  for (const { span } of info.openings) {
    if (span.from > from) spans.push({ from, to: span.from });
    from = Math.max(from, span.to);
  }
  spans.push({ from, to: Infinity });
  return spans;
};

/** A point at `along` mm on the axis, `offset` mm to its left. */
export const wallPoint = (info: WallInfo, along: number, offset: number): Vec2 => ({
  x: info.props.start.x + info.dir.x * along - info.dir.y * offset,
  y: info.props.start.y + info.dir.y * along + info.dir.x * offset,
});
