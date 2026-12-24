/**
 * Where a room's name and area go (design standard "Planta baixa · padrão de desenho", item 5,
 * and the reference plan, M5C.12): the name in bold capitals, 2.5 mm tall, and the area under it,
 * 2.3 mm, centred on the label point. The heights are the capitals' (cap height); a text's
 * height here is the font size, about 1.4 times its capitals. A name too wide for the room at
 * that point breaks between words ("ÁREA DE / SERVIÇO").
 */
import type { ElementId, Vec2 } from "@grafita/core";
import type { TextPrimitive } from "../primitives/primitives.ts";

export const NAME_HEIGHT = 175;
export const AREA_HEIGHT = 160;
const LINE = 1.17;
/** Rough width of a capital in Inter bold, as a share of the font size. */
const CHAR_WIDTH = 0.62;
/** The name may use this share of the room's width at the label. */
const ROOM_SHARE = 0.75;

/** The width of the region along the horizontal line through `at` (0 when outside). */
export const chordAt = (region: readonly Vec2[], at: Vec2): number => {
  const xs: number[] = [];
  region.forEach((a, i) => {
    const b = region[(i + 1) % region.length] as Vec2;
    if (a.y > at.y === b.y > at.y) return;
    xs.push(a.x + ((at.y - a.y) * (b.x - a.x)) / (b.y - a.y));
  });
  xs.sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const [x0, x1] = [xs[i] as number, xs[i + 1] as number];
    if (x0 <= at.x && at.x <= x1) return x1 - x0;
  }
  return 0;
};

/** The name in lines that fit `width` (one line when no width is known). */
export const nameLines = (name: string, width: number): string[] => {
  const fits = (s: string): boolean => s.length * NAME_HEIGHT * CHAR_WIDTH <= width * ROOM_SHARE;
  if (width <= 0 || fits(name)) return [name];
  const lines: string[] = [];
  for (const word of name.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
};

interface Label {
  readonly source: ElementId;
  readonly at: Vec2;
  readonly lines: readonly string[];
  readonly area?: string | undefined;
}

/** The name's lines, top first, and the area under them, centred on `at`. */
export const labelTexts = ({ source, at, lines, area }: Label): TextPrimitive[] => {
  const text = (y: number, value: string, height: number): TextPrimitive => ({
    kind: "text",
    source,
    position: { x: at.x, y: at.y + y },
    text: value,
    height,
    rotation: 0,
    align: "center",
    style: "detail",
  });
  const top = NAME_HEIGHT * 0.3 + (lines.length - 1) * NAME_HEIGHT * LINE * 0.5;
  const names = lines.map((line, i) => ({
    ...text(top - i * NAME_HEIGHT * LINE, line, NAME_HEIGHT),
    bold: true as const,
  }));
  const below = top - (lines.length - 1) * NAME_HEIGHT * LINE - NAME_HEIGHT * 1.1;
  return area === undefined ? names : [...names, text(below, area, AREA_HEIGHT)];
};
