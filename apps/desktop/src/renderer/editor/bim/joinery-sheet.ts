/**
 * "Detalhar marcenaria" (M4.4, joinery sheet template): one click creates the joinery detail
 * view of a run and a sheet holding it, the smallest paper (A3, A2, A1) where it fits at 1:20 or
 * 1:25, centred above the title block. Both are model data, made in one undoable command.
 */
import {
  DEFAULT_VIEW_SCALE,
  newViewId,
  putSheet,
  putView,
  SHEET_SIZES,
  transaction,
  type Command,
  type Element,
  type Model,
  type Sheet,
  type SheetSize,
  type View,
} from "@grafita/core";
import { boundsOf, joineryDetail, PLAIN_FORMAT, SHEET_MARGINS } from "@grafita/views";
import { newSheet } from "./saved-views.ts";

type Translate = (key: string, values?: Readonly<Record<string, string>>) => string;

/** Paper left free under the drawing for its title and the title block, in millimetres. */
const TITLE_BAND = 60;
const PAPERS: readonly SheetSize[] = ["A3", "A2", "A1"];
const SCALES = [20, 25] as const;

export interface JoineryDetail {
  readonly command: Command;
  readonly sheet: Sheet;
}

const drawingArea = (size: SheetSize): { w: number; h: number } => {
  const { width, height } = SHEET_SIZES[size];
  return {
    w: width - SHEET_MARGINS.left - SHEET_MARGINS.right - 10,
    h: height - SHEET_MARGINS.top - SHEET_MARGINS.bottom - TITLE_BAND,
  };
};

/** The first paper and scale where the detail fits; A1 at 1:50 when none does. */
const fit = (model: Model, view: View): { size: SheetSize; scale: number } => {
  const options = PAPERS.flatMap((size) => SCALES.map((scale) => ({ size, scale })));
  const fits = options.find(({ size, scale }) => {
    const extent = boundsOf(joineryDetail(model, { ...view, scale }, PLAIN_FORMAT));
    const area = drawingArea(size);
    return extent !== undefined && extent.w / scale <= area.w && extent.h / scale <= area.h;
  });
  return fits ?? { size: "A1", scale: DEFAULT_VIEW_SCALE };
};

export const detailJoinery = (model: Model, run: Element, t: Translate): JoineryDetail => {
  const name = typeof run.props["name"] === "string" ? run.props["name"] : "";
  const draft: View = {
    id: newViewId(),
    name: t("joinery.detailName", { name }),
    kind: "joinery",
    levelId: run.levelId,
    template: "general",
    style: "technical",
    scale: SCALES[0],
    hidden: [],
    element: run.id,
  };
  const { size, scale } = fit(model, draft);
  const view = { ...draft, scale };
  const { height } = SHEET_SIZES[size];
  const area = drawingArea(size);
  const sheet: Sheet = {
    ...newSheet(model, undefined, t),
    name: view.name,
    size,
    viewports: [
      {
        view: view.id,
        center: { x: SHEET_MARGINS.left + area.w / 2, y: height - SHEET_MARGINS.top - area.h / 2 },
      },
    ],
  };
  return { command: transaction("detail-joinery", [putView(view), putSheet(sheet)]), sheet };
};
