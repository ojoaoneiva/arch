/**
 * Draws text primitives with the Canvas 2D API, on a canvas laid over the WebGL plan. Text is
 * drawn as glyphs with fillText, never parsed as HTML, so a project's text cannot inject markup.
 * Heights are model millimetres, so text grows and shrinks with the zoom like the drawing; text
 * smaller than MIN_PIXELS is skipped (unreadable and costly on big plans).
 */
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive, TextPrimitive } from "@grafita/views";
import type { Rgb } from "../buffers/line-buffers.ts";
import { inkOf, primitiveColor, type Inks } from "../theme/drawing-style.ts";
import { worldToScreen, type Viewport } from "../viewport/viewport.ts";

export const MIN_TEXT_PIXELS = 3;
const FONT = "Inter, 'Segoe UI', sans-serif";

/** The subset of CanvasRenderingContext2D used here (lets tests pass a recorder). */
export type TextContext = Pick<
  CanvasRenderingContext2D,
  | "font"
  | "fillStyle"
  | "textAlign"
  | "textBaseline"
  | "save"
  | "restore"
  | "translate"
  | "rotate"
  | "fillText"
  | "clearRect"
>;

export const css = ([r, g, b]: Rgb): string =>
  `rgb(${String(Math.round(r * 255))} ${String(Math.round(g * 255))} ${String(Math.round(b * 255))})`;

export interface TextScene {
  readonly primitives: readonly DrawingPrimitive[];
  readonly preview: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly inks: Inks;
}

const texts = (list: readonly DrawingPrimitive[]): TextPrimitive[] =>
  list.filter((p): p is TextPrimitive => p.kind === "text");

export const drawTexts = (context: TextContext, scene: TextScene, view: Viewport): number => {
  context.clearRect(0, 0, view.width, view.height);
  let drawn = 0;
  const draw = (p: TextPrimitive, color: Rgb): void => {
    const pixels = p.height / view.mmPerPixel;
    if (pixels < MIN_TEXT_PIXELS) return;
    const at = worldToScreen(view, p.position);
    context.save();
    context.translate(at.x, at.y);
    // Screen y points down, so a counter-clockwise model angle is a negative screen rotation.
    context.rotate(-p.rotation);
    // The Canvas 2D API takes its drawing state as properties of the context.
    Object.assign(context, {
      font: `${p.bold === true ? "bold " : ""}${String(pixels)}px ${FONT}`,
      fillStyle: css(color),
      textAlign: p.align,
      textBaseline: "alphabetic",
    });
    context.fillText(p.text, 0, 0);
    context.restore();
    drawn += 1;
  };
  for (const p of texts(scene.primitives)) {
    const { style } = inkOf(scene.inks, p.source);
    draw(p, scene.selected.has(p.source) ? style.lines.selected : primitiveColor(style, p));
  }
  for (const p of texts(scene.preview)) draw(p, scene.inks.base.style.lines.preview);
  return drawn;
};
