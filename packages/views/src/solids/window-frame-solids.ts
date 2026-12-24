/**
 * A window's frame in 3D (M5B.17): the outer frame around the glass, a mullion between leaves
 * and, with a transom (bandeira), the bar under it. Bars are 50 mm wide and 60 mm deep, centred
 * in the wall like the plan's frame, so a section cuts them and an elevation sees their edges.
 */
import { transomHeight, windowPanels, type WindowProps } from "@grafita/core";
import { extrude, type Mesh } from "@grafita/geometry";
import { wallPoint, type WallInfo } from "../bim/wall-model.ts";

const BAR = 50;
const DEPTH = 60;

interface Opening {
  readonly info: WallInfo;
  readonly span: { readonly from: number; readonly to: number };
  readonly sill: number;
  readonly top: number;
}

const bar = (
  o: Opening,
  [a, b]: readonly [number, number],
  [z0, z1]: readonly [number, number],
) => {
  const mid = (o.info.left - o.info.right) / 2;
  const ring = [
    wallPoint(o.info, a, mid - DEPTH / 2),
    wallPoint(o.info, b, mid - DEPTH / 2),
    wallPoint(o.info, b, mid + DEPTH / 2),
    wallPoint(o.info, a, mid + DEPTH / 2),
  ];
  return extrude(ring, z0, z1);
};

export const windowFrame = (o: Opening, window: WindowProps): Mesh[] => {
  const { from, to } = o.span;
  const outer = [
    bar(o, [from, from + BAR], [o.sill, o.top]),
    bar(o, [to - BAR, to], [o.sill, o.top]),
    bar(o, [from + BAR, to - BAR], [o.sill, o.sill + BAR]),
    bar(o, [from + BAR, to - BAR], [o.top - BAR, o.top]),
  ];
  const transom = transomHeight(window);
  const head = transom > 0 ? o.top - transom : o.top;
  const mullions = windowPanels(window)
    .slice(1)
    .map((p) => bar(o, [from + p.from - BAR / 2, from + p.from + BAR / 2], [o.sill + BAR, head]));
  const under =
    transom > 0 ? [bar(o, [from + BAR, to - BAR], [head - BAR / 2, head + BAR / 2])] : [];
  return [...outer, ...mullions, ...under];
};
