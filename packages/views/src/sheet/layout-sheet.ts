/**
 * A sheet as paper primitives (M3.5): the frame, every viewport's view at its scale centred on
 * the viewport, the title under each view, the legends of technical plans and the title block.
 * The same list feeds the screen and the PDF (M3.6).
 *
 * Geometry note: a view point p (model mm) goes to paper as center + (p - c) / scale, where c is
 * the centre of the view's drawn extent: one uniform scaling and a translation.
 */
import {
  compose,
  scaling,
  SHEET_SIZES,
  translation,
  type ElementId,
  type Model,
  type Sheet,
  type Vec2,
  type View,
  type MonochromeInk,
  type ViewId,
  type ViewStyle,
} from "@grafita/core";
import { inkOfView } from "../style/ink-tones.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { transformPrimitive } from "../primitives/transform-primitive.ts";
import { deriveView, type ViewRegistries } from "../view/derive-view.ts";
import type { ViewFormat } from "../view/view-format.ts";
import { legendOf, LEGEND_WIDTH } from "./legends.ts";
import { boundsOf, paperLine, paperRect, paperText, type Rect } from "./paper.ts";
import { titleBlock, TITLE_BLOCK, type TitleValues } from "./title-block.ts";
import { revisionTable } from "./revision-table.ts";

export const SHEET_MARGINS = { left: 20, right: 7, top: 7, bottom: 7 } as const;

export interface PlacedViewport {
  readonly view: ViewId;
  /** Where the view's drawing landed, in paper mm. */
  readonly rect: Rect;
  /** Where the drawing's own (0, 0) falls on the sheet, for what is laid under its lines. */
  readonly origin: Vec2;
  /** The view's scale, for the pens of its lines (M5C.15). */
  readonly scale: number;
  readonly style: ViewStyle;
  readonly ink: MonochromeInk;
  /** The style's background is painted under the view (M10.24). */
  readonly background: boolean;
}

/** How far a view's background reaches past its drawing, in paper mm. */
const BACKGROUND_MARGIN = 6;

const withMargin = (r: Rect): Rect => ({
  x: r.x - BACKGROUND_MARGIN,
  y: r.y - BACKGROUND_MARGIN,
  w: r.w + 2 * BACKGROUND_MARGIN,
  h: r.h + 2 * BACKGROUND_MARGIN,
});

/** The area a view's background covers on the sheet. */
export const backgroundRect = (viewport: PlacedViewport): Rect => withMargin(viewport.rect);

export interface SheetLayout {
  readonly width: number;
  readonly height: number;
  readonly primitives: readonly DrawingPrimitive[];
  readonly viewports: readonly PlacedViewport[];
}

/** The title under a view belongs to the sheet: it keeps the sheet's ink whatever the style. */
const viewTitle = (
  view: View,
  index: number,
  { rect, source }: { readonly rect: Rect; readonly source: ElementId },
): DrawingPrimitive[] => {
  const c = { x: rect.x + 5, y: rect.y - 9 };
  return [
    {
      kind: "arc",
      source,
      center: c,
      radius: 4,
      startAngle: 0,
      sweep: 2 * Math.PI,
      style: "detail",
    },
    paperText(source)({ x: c.x, y: c.y - 1.2 }, String(index), 3, { align: "center" }),
    paperText(source)({ x: c.x + 7, y: c.y + 0.4 }, view.name, 3.5, { style: "note" }),
    paperLine(source, { x: c.x + 7, y: c.y - 1.4 }, { x: c.x + 60, y: c.y - 1.4 }),
    paperText(source)({ x: c.x + 7, y: c.y - 5.5 }, `1 : ${String(view.scale)}`, 2.3),
  ];
};

interface SheetContext {
  readonly model: Model;
  readonly reg: ViewRegistries;
  readonly format: ViewFormat;
}

interface Placed {
  readonly primitives: readonly DrawingPrimitive[];
  readonly rect: Rect;
  readonly origin: Vec2;
}

const placed = (ctx: SheetContext, view: View, center: { x: number; y: number }): Placed => {
  const drawn = deriveView(ctx.model, view, ctx.reg, ctx.format);
  const extent = boundsOf(drawn) ?? { x: 0, y: 0, w: 0, h: 0 };
  const c = { x: extent.x + extent.w / 2, y: extent.y + extent.h / 2 };
  const m = compose(
    compose(translation({ x: -c.x, y: -c.y }), scaling({ x: 0, y: 0 }, 1 / view.scale)),
    translation(center),
  );
  const rect = {
    x: center.x - extent.w / view.scale / 2,
    y: center.y - extent.h / view.scale / 2,
    w: extent.w / view.scale,
    h: extent.h / view.scale,
  };
  return {
    primitives: drawn.map((p) => ({
      ...transformPrimitive(p, m),
      source: view.id as unknown as ElementId,
    })),
    rect,
    origin: { x: center.x - c.x / view.scale, y: center.y - c.y / view.scale },
  };
};

const titleValues = (views: readonly View[], format: ViewFormat): TitleValues => {
  const scales = [...new Set(views.map((v) => v.scale))];
  return {
    drawing: views.map((v) => v.name).join(format.text("sheet.and")),
    scale: scales.length === 1 ? `1:${String(scales[0])}` : format.text("sheet.scaleIndicated"),
    format,
  };
};

export const layoutSheet = (
  model: Model,
  sheet: Sheet,
  reg: ViewRegistries,
  format: ViewFormat,
): SheetLayout => {
  const { width, height } = SHEET_SIZES[sheet.size];
  const source = sheet.id as unknown as ElementId;
  const inner = {
    x: SHEET_MARGINS.left,
    y: SHEET_MARGINS.bottom,
    w: width - SHEET_MARGINS.left - SHEET_MARGINS.right,
    h: height - SHEET_MARGINS.top - SHEET_MARGINS.bottom,
  };
  const out: DrawingPrimitive[] = [...paperRect(source, inner)];
  const viewports: PlacedViewport[] = [];
  const views: View[] = [];
  let legendX = inner.x + 3;
  sheet.viewports.forEach((viewport, i) => {
    const view = model.views.get(viewport.view);
    if (view === undefined) return;
    views.push(view);
    const drawn = placed({ model, reg, format }, view, viewport.center);
    out.push(...drawn.primitives, ...viewTitle(view, i + 1, { rect: drawn.rect, source }));
    viewports.push({
      view: view.id,
      rect: drawn.rect,
      origin: drawn.origin,
      scale: view.scale,
      style: view.style,
      ink: inkOfView(model, view),
      background: view.plainBackground !== true,
    });
    const legend = legendOf(model, view, format);
    if (legend === undefined) return;
    const m = translation({ x: legendX, y: inner.y + 3 + legend.height });
    out.push(...legend.primitives.map((p) => transformPrimitive(p, m)));
    legendX += LEGEND_WIDTH + 4;
  });
  out.push(
    ...titleBlock(model, sheet, titleValues(views, format), {
      x: inner.x + inner.w,
      y: inner.y,
    }),
    ...revisionTable(sheet, format, { x: inner.x + inner.w, y: inner.y + 6 * TITLE_BLOCK.row }),
  );
  return { width, height, primitives: out, viewports };
};

/** Where a new viewport goes: the free middle of the sheet, right of the ones already there. */
export const nextViewportCenter = (sheet: Sheet): { x: number; y: number } => {
  const { width, height } = SHEET_SIZES[sheet.size];
  const slots = sheet.viewports.length + 1;
  const usable = width - SHEET_MARGINS.left - SHEET_MARGINS.right - TITLE_BLOCK.width / 2;
  return { x: SHEET_MARGINS.left + (usable * (slots - 0.5)) / slots, y: height * 0.58 };
};
