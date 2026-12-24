/**
 * The technical symbol library (M3.9, board "Símbolos técnicos"): electrical points and
 * luminaires as blocks with attributes. Sizes are plan millimetres at 1:50 (a 150 mm outlet
 * prints 3 mm). Registered by id, so a device stores only its symbol id (rule 4).
 */
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { kitFor, v, type Kit } from "./symbol-kit.ts";
import { FINISH_SYMBOLS } from "./finish-symbols.ts";
import { LIGHTING_SYMBOLS } from "./lighting-symbols.ts";
import type { SymbolInput, TechnicalSymbol } from "./symbol-types.ts";

export type { SymbolInput, SymbolTone, TechnicalSymbol } from "./symbol-types.ts";

const STEM = 80;
const TRI = { half: 65, length: 150 };
const R_SWITCH = 70;

const outlet =
  (fill: "none" | "half" | "full") =>
  (k: Kit, input: SymbolInput): DrawingPrimitive[] => {
    const tone = input.tone === "red" ? "note" : "electrical";
    const tri = [v(STEM, -TRI.half), v(STEM + TRI.length, 0), v(STEM, TRI.half)];
    const out = [k.fill(tri, "paper"), k.line(v(0, 0), v(STEM, 0)), ...k.polygon(tri)];
    if (fill === "half")
      out.push(k.fill([v(STEM, -TRI.half), v(STEM + TRI.length, 0), v(STEM, 0)], tone));
    if (fill === "full") out.push(k.fill(tri, tone));
    return out;
  };

const boxed =
  (filled: boolean) =>
  (k: Kit, input: SymbolInput): DrawingPrimitive[] => {
    const tone = input.tone === "red" ? "note" : "electrical";
    const box = [v(-110, -80), v(110, -80), v(110, 80), v(-110, 80)];
    const tri = [v(-60, -50), v(70, 0), v(-60, 50)];
    return [
      k.fill(box, "paper"),
      ...k.polygon(box),
      ...(filled ? [k.fill(tri, tone)] : []),
      ...k.polygon(tri),
    ];
  };

const switchOf =
  (kind: "simple" | "three-way" | "four-way", sections = 1) =>
  (k: Kit): DrawingPrimitive[] => {
    const cx = STEM + R_SWITCH;
    const out = [k.line(v(0, 0), v(STEM, 0)), k.disc(v(cx, 0), R_SWITCH, "paper")];
    if (kind === "three-way") out.push(k.disc(v(cx, 0), R_SWITCH, "electrical"));
    if (kind === "four-way") {
      const half = Array.from({ length: 9 }, (_, i) => {
        const t = (Math.PI * i) / 8;
        return v(cx + R_SWITCH * Math.cos(t), R_SWITCH * Math.sin(t));
      });
      out.push(k.fill(half, "electrical"));
    }
    out.push(k.circle(v(cx, 0), R_SWITCH));
    for (let i = 0; i < (kind === "simple" ? sections : 0); i += 1) {
      const y = (i - (sections - 1) / 2) * 45;
      out.push(k.line(v(cx + R_SWITCH, y), v(cx + R_SWITCH + 70, y)));
    }
    return out;
  };

const SYMBOLS: readonly TechnicalSymbol[] = [
  { id: "outlet-low", system: "electrical", onWall: true, label: v(300, 90), draw: outlet("none") },
  { id: "outlet-mid", system: "electrical", onWall: true, label: v(300, 90), draw: outlet("half") },
  {
    id: "outlet-high",
    system: "electrical",
    onWall: true,
    label: v(300, 90),
    draw: outlet("full"),
  },
  {
    id: "outlet-floor",
    system: "electrical",
    onWall: false,
    label: v(200, 120),
    draw: boxed(false),
  },
  {
    id: "outlet-ceiling",
    system: "electrical",
    onWall: false,
    label: v(200, 120),
    draw: boxed(true),
  },
  {
    id: "switch-1",
    system: "electrical",
    onWall: true,
    label: v(330, 100),
    draw: switchOf("simple", 1),
  },
  {
    id: "switch-2",
    system: "electrical",
    onWall: true,
    label: v(330, 100),
    draw: switchOf("simple", 2),
  },
  {
    id: "switch-3",
    system: "electrical",
    onWall: true,
    label: v(330, 100),
    draw: switchOf("simple", 3),
  },
  {
    id: "switch-three-way",
    system: "electrical",
    onWall: true,
    label: v(300, 100),
    draw: switchOf("three-way"),
  },
  {
    id: "switch-four-way",
    system: "electrical",
    onWall: true,
    label: v(300, 100),
    draw: switchOf("four-way"),
  },
  {
    id: "panel",
    system: "electrical",
    onWall: true,
    label: v(230, 160),
    draw: (k: Kit): readonly DrawingPrimitive[] => {
      const box = [v(0, -130), v(110, -130), v(110, 130), v(0, 130)];
      return [k.fill([v(0, 130), v(110, -130), v(110, 130)], "electrical"), ...k.polygon(box)];
    },
  },
  {
    id: "ac",
    system: "electrical",
    onWall: true,
    label: v(150, 230),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.fill([v(0, -160), v(50, -160), v(50, 160), v(0, 160)], "electrical"),
    ],
  },
  {
    id: "data",
    system: "electrical",
    onWall: true,
    label: v(250, 100),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.line(v(0, 0), v(160, 0)),
      k.line(v(160, 0), v(60, -60)),
      k.line(v(160, 0), v(60, 60)),
    ],
  },
  {
    id: "tv",
    system: "electrical",
    onWall: true,
    label: v(250, 100),
    draw: (k: Kit): readonly DrawingPrimitive[] => k.polygon([v(40, 0), v(160, -70), v(160, 70)]),
  },
  {
    id: "bell",
    system: "electrical",
    onWall: false,
    label: v(150, 120),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.circle(v(0, 0), 80),
      k.disc(v(0, 0), 25, "electrical"),
    ],
  },
  {
    id: "hdmi",
    system: "electrical",
    onWall: false,
    label: v(150, 120),
    draw: (k: Kit): readonly DrawingPrimitive[] => {
      const box = [v(-80, -80), v(80, -80), v(80, 80), v(-80, 80)];
      return [
        ...k.polygon(box),
        k.line(box[0] ?? v(0, 0), box[2] ?? v(0, 0)),
        k.line(box[1] ?? v(0, 0), box[3] ?? v(0, 0)),
      ];
    },
  },
  ...LIGHTING_SYMBOLS,
  ...FINISH_SYMBOLS,
];

const TONE_STYLE = { red: "note", blue: "electrical", black: "detail" } as const;

const BY_ID = new Map(SYMBOLS.map((symbol) => [symbol.id, symbol]));

export const TECHNICAL_SYMBOLS: readonly TechnicalSymbol[] = SYMBOLS;

export const technicalSymbol = (id: string): TechnicalSymbol | undefined => BY_ID.get(id);

/** The symbol drawn at its placement; an unknown id draws a small question box. */
export const drawSymbol = (id: string, input: SymbolInput): readonly DrawingPrimitive[] => {
  const k = kitFor(input, TONE_STYLE[input.tone]);
  const symbol = BY_ID.get(id);
  if (symbol !== undefined) return symbol.draw(k, input);
  return [
    ...k.polygon([v(-80, -80), v(80, -80), v(80, 80), v(-80, 80)]),
    k.text(v(0, -35), "?", 90),
  ];
};
