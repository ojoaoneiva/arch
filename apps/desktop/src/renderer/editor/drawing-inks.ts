/**
 * The style, scale and background of what is shown (M10.24): one for a view, one per viewport on
 * a sheet. The screen and the PDF both start here, so a view prints in the colours it shows.
 */
import type { ElementId, Model } from "@grafita/core";
import { drawingStyle, type Ink, type Inks, type Paper } from "@grafita/render2d";
import { backgroundRect, inkOfView, type SheetLayout } from "@grafita/views";

const LEVEL_SCALE = 50;
/** A level's working plan, and the sheet's own lines. */
export const WORKING_INKS: Inks = {
  base: { style: drawingStyle("technical"), unit: LEVEL_SCALE },
};

export interface DrawingInks {
  readonly inks: Inks;
  readonly papers: readonly Paper[];
}

export const WORKING: DrawingInks = { inks: WORKING_INKS, papers: [] };

export const viewInks = (model: Model, id: string): DrawingInks => {
  const view = [...model.views.values()].find((v) => v.id === id);
  // A 3D view shows its level's working plan beside it (M5C.1).
  if (view === undefined || view.kind === "3d") return WORKING;
  const style = drawingStyle(view.style, inkOfView(model, view));
  const { background: color } = style;
  return {
    inks: { base: { style, unit: view.scale } },
    papers: color === undefined ? [] : [{ color }],
  };
};

export const sheetInks = (layout: SheetLayout): DrawingInks => {
  const bySource = new Map<ElementId, Ink>();
  const papers: Paper[] = [];
  for (const viewport of layout.viewports) {
    const style = drawingStyle(viewport.style, viewport.ink);
    bySource.set(viewport.view as unknown as ElementId, { style, unit: 1 });
    if (viewport.background && style.background !== undefined)
      papers.push({ color: style.background, rect: backgroundRect(viewport) });
  }
  return { inks: { base: { style: drawingStyle("technical"), unit: 1 }, bySource }, papers };
};
