/** Select: a click picks the nearest element within tolerance; a click on empty space clears. */
import { pickElement } from "@grafita/views";
import { hintOnly, type Tool } from "./tool.ts";

export const SELECT_HINT = "hint.select";

export const createSelectTool = (): Tool => ({
  start: () => hintOnly(SELECT_HINT),
  pointerDown: (context, point) => {
    const id = pickElement(context.primitives, point, context.toleranceMm);
    return { ...hintOnly(SELECT_HINT), selection: new Set(id === undefined ? [] : [id]) };
  },
  pointerMove: () => hintOnly(SELECT_HINT),
});
