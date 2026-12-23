/**
 * The standard title block (M3.5, board "Carimbo padrão"): 180 mm wide in the lower right
 * corner, fields from the project and the sheet. Sheet number, drawing titles, scale, date and
 * revision are filled in here, never typed.
 */
import type { ElementId, Model, Sheet } from "@grafita/core";
import { EMPTY_PROJECT_INFO } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { ViewFormat } from "../view/view-format.ts";
import { paperLine, paperRect, paperText, type Rect } from "./paper.ts";

export const TITLE_BLOCK = { width: 180, row: 9, side: 45 } as const;
const LABEL = 1.6;
const VALUE = 2.3;

export interface TitleValues {
  readonly drawing: string;
  readonly scale: string;
  readonly format: ViewFormat;
}

interface Cell {
  readonly label: string;
  readonly value: string;
  readonly x: number;
  readonly w: number;
  readonly row: number;
}

const cells = (model: Model, sheet: Sheet, values: TitleValues, w: number): Cell[] => {
  const { format } = values;
  const info = model.project.info ?? EMPTY_PROJECT_INFO;
  const half = w / 2;
  const responsible = [info.responsible, info.registration].filter((s) => s !== "").join(" · ");
  const date = [sheet.date === "" ? "" : format.date(sheet.date), sheet.revision]
    .filter((s) => s !== "")
    .join(" · ");
  const t = (key: string): string => format.text(`titleBlock.${key}`);
  return [
    { label: t("stage"), value: info.stage, x: 0, w, row: 5 },
    { label: t("project"), value: model.project.name, x: 0, w, row: 4 },
    { label: t("drawing"), value: values.drawing, x: 0, w, row: 3 },
    { label: t("responsible"), value: responsible, x: 0, w: half, row: 2 },
    { label: t("designer"), value: info.designer, x: half, w: half, row: 2 },
    { label: t("client"), value: info.client, x: 0, w: half, row: 1 },
    { label: t("date"), value: date, x: half, w: half, row: 1 },
    { label: t("address"), value: info.address, x: 0, w, row: 0 },
  ];
};

/** The title block with its lower right corner at `corner`. */
export const titleBlock = (
  model: Model,
  sheet: Sheet,
  values: TitleValues,
  corner: { readonly x: number; readonly y: number },
): DrawingPrimitive[] => {
  const { format } = values;
  const source = sheet.id as unknown as ElementId;
  const { width, row, side } = TITLE_BLOCK;
  const main = width - side;
  const o = { x: corner.x - width, y: corner.y };
  const out: DrawingPrimitive[] = [
    {
      kind: "fill",
      source,
      ring: [
        o,
        { x: corner.x, y: o.y },
        { x: corner.x, y: o.y + 6 * row },
        { x: o.x, y: o.y + 6 * row },
      ],
      tone: "paper",
      style: "detail",
    },
  ];
  const cell = (c: Cell): void => {
    const r: Rect = { x: o.x + c.x, y: o.y + c.row * row, w: c.w, h: row };
    out.push(
      ...paperRect(source, r),
      paperText(source)({ x: r.x + 1.5, y: r.y + row - 2.6 }, c.label, LABEL),
    );
    out.push(paperText(source)({ x: r.x + 1.5, y: r.y + 1.8 }, c.value, VALUE));
  };
  cells(model, sheet, values, main).forEach(cell);
  const info = model.project.info ?? EMPTY_PROJECT_INFO;
  const sideX = o.x + main;
  out.push(...paperRect(source, { x: sideX, y: o.y + 2 * row, w: side, h: 4 * row }));
  out.push(
    paperText(source)({ x: sideX + side / 2, y: o.y + 4 * row - 1 }, info.office, 2.5, {
      align: "center",
    }),
  );
  cell({ label: format.text("titleBlock.sheet"), value: sheet.number, x: main, w: side, row: 1 });
  cell({ label: format.text("titleBlock.scale"), value: values.scale, x: main, w: side, row: 0 });
  out.push(paperLine(source, { x: o.x, y: o.y + 6 * row }, { x: corner.x, y: o.y + 6 * row }));
  return out;
};
