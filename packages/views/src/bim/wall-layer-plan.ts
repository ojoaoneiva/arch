/**
 * The cut of a wall layer by layer (board "Parede com camadas", "Resultado na planta"). Each
 * layer is a band across the wall: measured from the axis towards the left face, layer i runs
 * from `left − (sum of the layers before it)` down by its thickness. Clipping the wall's cut
 * ring (already cut at openings) to that band gives the layer's piece, filled as the layer
 * says: solid (the dark poché), hatch (diagonal lines), dots (short dashes) or none. Thin lines
 * mark where one layer meets the next.
 */
import type { LayerFill, Vec2 } from "@grafita/core";
import { clipBand, clipSegment, hatchSegments } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { WallInfo } from "./wall-model.ts";

const HATCH_SPACING = 40;
const DOT_ROWS = 22;
const DOT = { length: 5, step: 22 };

type Segment = readonly [Vec2, Vec2];

/** Short dashes along a segment, `DOT.step` apart. */
const dashes = ([a, b]: Segment): Segment[] => {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const out: Segment[] = [];
  for (let s = 0; s + DOT.length <= length; s += DOT.step) {
    const at = (d: number): Vec2 => ({
      x: a.x + ((b.x - a.x) * d) / length,
      y: a.y + ((b.y - a.y) * d) / length,
    });
    out.push([at(s), at(s + DOT.length)]);
  }
  return out;
};

const segmentsOf = (ring: readonly Vec2[], fill: LayerFill, along: number): Segment[] => {
  if (fill === "hatch") return hatchSegments(ring, along + Math.PI / 4, HATCH_SPACING);
  if (fill === "dots") return hatchSegments(ring, along, DOT_ROWS).flatMap(dashes);
  return [];
};

const fillOf = (info: WallInfo, ring: readonly Vec2[], fill: LayerFill): DrawingPrimitive[] => {
  const source = info.element.id;
  if (fill === "solid") return [{ kind: "fill", source, ring, tone: "cut", style: "detail" }];
  const along = Math.atan2(info.dir.y, info.dir.x);
  return segmentsOf(ring, fill, along).map(([a, b]) => ({
    kind: "line",
    source,
    a,
    b,
    style: "hatch",
  }));
};

/** Whether the wall is drawn layer by layer: some layer has a fill of its own. */
export const drawsLayers = (info: WallInfo): boolean =>
  info.layers.some((layer) => layer.fill !== undefined);

/** The layers' fills over the cut pieces `rings` (one per stretch between openings). */
export const layerFills = (
  info: WallInfo,
  rings: readonly (readonly Vec2[])[],
): DrawingPrimitive[] => {
  const normal = { x: -info.dir.y, y: info.dir.x };
  let top = info.left;
  const out: DrawingPrimitive[] = [];
  for (const layer of info.layers) {
    const band = { origin: info.props.start, dir: normal, from: top - layer.thickness, to: top };
    for (const ring of rings) {
      const piece = clipBand(ring, band);
      if (piece.length >= 3) out.push(...fillOf(info, piece, layer.fill ?? "solid"));
    }
    top -= layer.thickness;
  }
  return out;
};

/** The lines between layers, inside the cut pieces. */
export const layerJoints = (
  info: WallInfo,
  rings: readonly (readonly Vec2[])[],
): DrawingPrimitive[] => {
  const normal = { x: -info.dir.y, y: info.dir.x };
  const reach = info.length + 2 * (info.left + info.right) + 1000;
  const from = {
    x: info.props.start.x - info.dir.x * reach,
    y: info.props.start.y - info.dir.y * reach,
  };
  let top = info.left;
  const out: DrawingPrimitive[] = [];
  for (const layer of info.layers.slice(0, -1)) {
    top -= layer.thickness;
    const a = { x: from.x + normal.x * top, y: from.y + normal.y * top };
    const b = { x: a.x + info.dir.x * reach * 2, y: a.y + info.dir.y * reach * 2 };
    for (const ring of rings)
      for (const [p, q] of clipSegment(ring, a, b))
        out.push({ kind: "line", source: info.element.id, a: p, b: q, style: "detail" });
  }
  return out;
};
