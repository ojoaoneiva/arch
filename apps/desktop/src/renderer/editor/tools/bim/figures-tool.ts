/**
 * Figuras (M9, M10.27): sets down what its picker holds, a plant of the vegetation library or a
 * person, or a light (M11.6). The tools stay behind one, so choosing the other kind needs no new activation.
 */
import type { Tool, ToolContext, ToolStep } from "../tool.ts";
import { createDeviceTool } from "./device-tool.ts";
import { createEntourageTool } from "./entourage-tool.ts";
import { createLibraryTool, fromFigure } from "./library-tool.ts";

export const createFiguresTool = (): Tool => {
  const plants = createLibraryTool(fromFigure);
  const people = createEntourageTool((context) => context.defaults.figure.person ?? "standing");
  const lights = createDeviceTool("figure");
  const chosen = ({ defaults: { figure } }: ToolContext): Tool => {
    if (figure.light !== undefined) return lights;
    return figure.person === undefined ? plants : people;
  };
  return {
    repeats: true,
    start: (context) => chosen(context).start(context),
    pointerDown: (context, point) => chosen(context).pointerDown(context, point),
    pointerMove: (context, point) => chosen(context).pointerMove(context, point),
    flip: (context) => chosen(context).flip?.(context),
    finish: (context): ToolStep => {
      const tool = chosen(context);
      return tool.finish?.(context) ?? tool.start(context);
    },
  };
};
