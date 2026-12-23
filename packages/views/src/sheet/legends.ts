/**
 * Legends of the technical plans (M3.8): the symbols a plan actually uses, and for the plan of
 * finishes a table with each finish's quantity (floor and ceiling in m², walls in m² up to the
 * ceiling height, baseboards in m). Drawn in paper millimetres from the top left corner down.
 */
import {
  DEVICE,
  ROOM,
  scaling,
  translation,
  compose,
  type DeviceProps,
  type ElementId,
  type FinishKind,
  type Model,
  type RoomProps,
  type View,
} from "@grafita/core";
import { area } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { transformPrimitive } from "../primitives/transform-primitive.ts";
import { roomRegion } from "../bim/room-region.ts";
import { drawSymbol } from "../technical/symbols.ts";
import type { ViewFormat } from "../view/view-format.ts";
import { paperLine, paperRect, paperText } from "./paper.ts";

export const LEGEND_WIDTH = 120;
const ROW = 6;
const HEADER = 8;
const DEFAULT_CEILING = 2600;

export interface Legend {
  readonly primitives: readonly DrawingPrimitive[];
  readonly height: number;
}

const frame = (source: ElementId, title: string, rows: number): DrawingPrimitive[] => {
  const h = HEADER + rows * ROW + 2;
  return [
    ...paperRect(source, { x: 0, y: -h, w: LEGEND_WIDTH, h }),
    paperLine(source, { x: 0, y: -HEADER }, { x: LEGEND_WIDTH, y: -HEADER }),
    paperText(source)({ x: 2, y: -HEADER + 2.4 }, title, 2.5, { style: "note" }),
  ];
};

const symbolLegend = (model: Model, view: View, format: ViewFormat): Legend | undefined => {
  const system = view.template === "lighting" ? "lighting" : "electrical";
  const used = new Map<string, boolean>();
  for (const e of model.elements.values()) {
    if (e.kind !== DEVICE || e.levelId !== view.levelId) continue;
    const p = e.props as unknown as DeviceProps;
    if (p.system === system) used.set(p.symbol, (used.get(p.symbol) ?? false) || p.voltage === 220);
  }
  if (used.size === 0) return undefined;
  const source = view.id as unknown as ElementId;
  const out = frame(source, format.text(`legend.${system}`), used.size);
  [...used.keys()].sort().forEach((id, i) => {
    const y = -HEADER - (i + 0.5) * ROW - 1;
    const symbol = drawSymbol(id, {
      source,
      position: { x: 0, y: 0 },
      rotation: 0,
      tone: "blue",
      length: 600,
    });
    const m = compose(scaling({ x: 0, y: 0 }, 1 / 50), translation({ x: 6, y }));
    out.push(...symbol.map((p) => transformPrimitive(p, m)));
    out.push(paperText(source)({ x: 18, y: y - 0.9 }, format.text(`symbol.${id}`), 2));
  });
  return { primitives: out, height: HEADER + used.size * ROW + 2 };
};

type Quantities = Map<string, { kind: FinishKind; value: number }>;

const addQuantity = (
  q: Quantities,
  code: string | undefined,
  kind: FinishKind,
  value: number,
): void => {
  if (code === undefined || code === "") return;
  const key = `${kind}:${code}`;
  q.set(key, { kind, value: (q.get(key)?.value ?? 0) + value });
};

const perimeterOf = (ring: readonly { x: number; y: number }[]): number =>
  ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    return sum + Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);

/** Quantity of each finish code on the level, by kind. */
export const finishQuantities = (model: Model, view: Pick<View, "levelId">): Quantities => {
  const q: Quantities = new Map();
  for (const room of model.elements.values()) {
    if (room.kind !== ROOM || room.levelId !== view.levelId) continue;
    const p = room.props as unknown as RoomProps;
    const region = roomRegion(model, room);
    if (p.finishes === undefined || region === undefined) continue;
    const floor = area(region) / 1e6;
    const perimeter = perimeterOf(region) / 1000;
    addQuantity(q, p.finishes.floor, "floor", floor);
    addQuantity(q, p.finishes.ceiling, "ceiling", floor);
    addQuantity(
      q,
      p.finishes.wall,
      "wall",
      (perimeter * (p.ceilingHeight ?? DEFAULT_CEILING)) / 1000,
    );
    addQuantity(q, p.finishes.baseboard, "baseboard", perimeter);
  }
  return q;
};

const finishesLegend = (model: Model, view: View, format: ViewFormat): Legend | undefined => {
  const q = finishQuantities(model, view);
  if (q.size === 0) return undefined;
  const source = view.id as unknown as ElementId;
  const names = new Map((model.project.finishes ?? []).map((f) => [`${f.kind}:${f.code}`, f.name]));
  const out = frame(source, format.text("legend.finishes"), q.size);
  [...q.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([key, { kind, value }], i) => {
      const y = -HEADER - (i + 1) * ROW + 1.6;
      const unit = kind === "baseboard" ? "m" : "m²";
      out.push(paperText(source)({ x: 2, y }, key.split(":")[1] ?? "", 2));
      out.push(paperText(source)({ x: 12, y }, format.text(`finish.${kind}`), 2));
      out.push(paperText(source)({ x: 34, y }, names.get(key) ?? "", 2));
      out.push(
        paperText(source)({ x: LEGEND_WIDTH - 2, y }, `${format.decimal(value, 2)} ${unit}`, 2, {
          align: "right",
        }),
      );
    });
  return { primitives: out, height: HEADER + q.size * ROW + 2 };
};

/** The legend a view brings to its sheet, if its template has one. */
export const legendOf = (model: Model, view: View, format: ViewFormat): Legend | undefined => {
  if (view.kind !== "plan") return undefined;
  if (view.template === "electrical" || view.template === "lighting")
    return symbolLegend(model, view, format);
  if (view.template === "finishes") return finishesLegend(model, view, format);
  return undefined;
};
