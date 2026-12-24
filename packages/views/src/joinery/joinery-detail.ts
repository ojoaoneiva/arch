/**
 * The joinery detail drawing (M4.3): the sheet a joiner builds from. External and internal
 * elevations side by side with chain dimensions, the plan above them, a side section and an
 * isometric, then the cut list. Everything is generated from the cabinet run, so the detail
 * follows every change of its parameters.
 *
 * Two rows: elevations and section below, plan, isometric and cut list above. Sizes on paper
 * are fixed (texts 2.5 mm, gaps 30 mm across and 40 mm between rows, room for the titles); multiplied by the view's scale they
 * become model millimetres, so the detail reads the same at 1:20 or 1:25.
 */
import {
  vec2,
  type ElementId,
  type JoineryProps,
  type Model,
  type View,
  type Vec2,
} from "@grafita/core";
import { dimensionPrimitives, formatLength } from "../elements/annotation-plans.ts";
import type { DrawingPrimitive, LineStyle, TextAlign } from "../primitives/primitives.ts";
import type { ViewFormat } from "../view/view-format.ts";
import {
  externalElevation,
  internalElevation,
  isometric,
  isometricWidth,
  planFromAbove,
  sideSection,
  type Pen,
} from "./joinery-drawings.ts";
import { cutList } from "./joinery-model.ts";
import { bayFloor, joineryPanels, moduleEdges } from "./joinery-panels.ts";

interface Paper {
  readonly source: ElementId;
  /** Model millimetres per paper millimetre. */
  readonly k: number;
  readonly format: ViewFormat;
}

const text = (
  paper: Paper,
  at: Vec2,
  value: string,
  options: { readonly size?: number; readonly align?: TextAlign; readonly style?: LineStyle } = {},
): DrawingPrimitive => ({
  kind: "text",
  source: paper.source,
  position: at,
  text: value,
  height: (options.size ?? 2.5) * paper.k,
  rotation: 0,
  align: options.align ?? "left",
  style: options.style ?? "detail",
});

const chain = (paper: Paper, points: readonly Vec2[], offset: number): DrawingPrimitive[] => {
  const unique = points.filter(
    (p, i) =>
      i === 0 || Math.hypot(p.x - (points[i - 1]?.x ?? 0), p.y - (points[i - 1]?.y ?? 0)) > 0.5,
  );
  if (unique.length < 2) return [];
  return dimensionPrimitives(
    paper.source,
    { points: unique, offset: offset * paper.k, textHeight: 2.5 * paper.k },
    formatLength,
  );
};

const shift = (at: Vec2, points: readonly Vec2[]): Vec2[] =>
  points.map((p) => vec2(p.x + at.x, p.y + at.y));

const externalDimensions = (paper: Paper, at: Vec2, props: JoineryProps): DrawingPrimitive[] => {
  const edges = moduleEdges(props.modules);
  const width = edges.at(-1) ?? 0;
  const first = props.modules[0];
  const drawers = Array.from(
    { length: first?.drawers ?? 0 },
    (_, k) => props.plinth + (k + 1) * props.drawerHeight,
  );
  const heights = [0, props.plinth, ...drawers, props.height];
  return [
    ...chain(
      paper,
      shift(
        at,
        edges.map((x) => vec2(x, 0)),
      ),
      -10,
    ),
    ...chain(paper, shift(at, [vec2(0, 0), vec2(width, 0)]), -18),
    ...chain(
      paper,
      shift(
        at,
        heights.map((z) => vec2(0, z)),
      ),
      10,
    ),
    ...chain(paper, shift(at, [vec2(0, 0), vec2(0, props.height)]), 18),
  ];
};

/** Shelf positions of each module, chained on the right of the internal elevation. */
const internalDimensions = (paper: Paper, at: Vec2, props: JoineryProps): DrawingPrimitive[] => {
  const width = moduleEdges(props.modules).at(-1) ?? 0;
  const shelves = joineryPanels(props).filter((p) => p.role === "shelf" && p.module === 0);
  const first = props.modules[0];
  if (first === undefined || shelves.length === 0) return [];
  const zs = [
    bayFloor(props, first),
    ...shelves.map((s) => s.z + s.h / 2),
    props.height - props.thickness,
  ];
  return chain(
    paper,
    shift(
      at,
      zs.map((z) => vec2(width, z)),
    ),
    -10,
  );
};

const title = (paper: Paper, at: Vec2, width: number, key: string): DrawingPrimitive =>
  text(paper, vec2(at.x + width / 2, at.y - 30 * paper.k), paper.format.text(key), {
    size: 3.5,
    align: "center",
  });

const materialNote = (paper: Paper, at: Vec2, props: JoineryProps): DrawingPrimitive => {
  const material = paper.format.text(`material.${props.material}`);
  const value = `${props.name} · ${material} ${String(props.thickness)} mm`;
  return text(paper, vec2(at.x, at.y - 38 * paper.k), value, { style: "note" });
};

const cutTable = (paper: Paper, at: Vec2, props: JoineryProps): DrawingPrimitive[] => {
  const rows = cutList(props).map((item, i) => {
    const name = paper.format.text(`joinery.part.${item.role}`);
    const size = `${String(item.count)} × ${String(item.length)} × ${String(item.width)} × ${String(item.thickness)}`;
    const y = at.y - (i + 1) * 5 * paper.k;
    return [text(paper, vec2(at.x, y), name), text(paper, vec2(at.x + 45 * paper.k, y), size)];
  });
  return [text(paper, at, paper.format.text("joinery.cutList"), { size: 3.5 }), ...rows.flat()];
};

export const joineryDetail = (
  model: Model,
  view: View,
  format: ViewFormat,
): readonly DrawingPrimitive[] => {
  const element = view.element === undefined ? undefined : model.elements.get(view.element);
  if (element?.kind !== "joinery") return [];
  const props = element.props as unknown as JoineryProps;
  const paper: Paper = { source: element.id, k: view.scale, format };
  const gap = 30 * paper.k;
  const width = moduleEdges(props.modules).at(-1) ?? 0;
  const middle = Math.max(width, isometricWidth(props));
  const ext = vec2(0, 0);
  const int = vec2(width + gap, 0);
  const section = vec2(int.x + middle + gap, 0);
  const plan = vec2(0, props.height + 40 * paper.k);
  const iso = vec2(int.x, plan.y + props.depth / 2);
  const top = iso.y + width / 2 + props.height;
  const pen = (at: Vec2): Pen => ({ source: element.id, at });
  return [
    ...externalElevation(pen(ext), props),
    ...externalDimensions(paper, ext, props),
    title(paper, ext, width, "joinery.external"),
    materialNote(paper, ext, props),
    ...internalElevation(pen(int), props),
    ...internalDimensions(paper, int, props),
    title(paper, int, width, "joinery.internal"),
    ...planFromAbove(pen(plan), props),
    title(paper, plan, width, "joinery.plan"),
    ...sideSection(pen(section), props),
    title(paper, section, props.depth, "joinery.section"),
    ...isometric(pen(iso), props),
    title(paper, iso, isometricWidth(props), "joinery.isometric"),
    ...cutTable(paper, vec2(section.x, top), props),
  ];
};
