/**
 * Finish tags of the technical library (M5B.16, block "Revestimento"): the marks an interior
 * plan puts in a room to say which finish goes on the floor, the walls, the ceiling and the
 * skirting, each with the finish's code inside ("P01"). Drawn in black, plan mm at 1:50: a
 * 440 mm tag prints about 9 mm. The code is the device's `circuit` field.
 */
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { v, type Kit } from "./symbol-kit.ts";
import type { SymbolInput, TechnicalSymbol } from "./symbol-types.ts";

const R = 220;
const CODE_HEIGHT = 90;

const code = (k: Kit, input: SymbolInput, y = 0): DrawingPrimitive[] =>
  input.code === undefined || input.code === ""
    ? []
    : [k.text(v(0, y - CODE_HEIGHT / 2), input.code, CODE_HEIGHT, "detail")];

const ring = (n: number, r: number, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (2 * Math.PI * i) / n;
    return v(r * Math.cos(a), r * Math.sin(a));
  });

const tag = (
  id: string,
  outline: (k: Kit) => DrawingPrimitive[],
  points: readonly { x: number; y: number }[],
): TechnicalSymbol => ({
  id,
  system: "finish",
  onWall: false,
  label: v(0, R + 120),
  draw: (k: Kit, input: SymbolInput): readonly DrawingPrimitive[] => [
    k.fill(points, "paper"),
    ...outline(k),
    ...code(k, input),
  ],
});

const circle = ring(24, R);
const hexagon = ring(6, R);
const diamond = ring(4, R * 1.15);
const strip = [
  v(-R * 1.3, -R * 0.6),
  v(R * 1.3, -R * 0.6),
  v(R * 1.3, R * 0.6),
  v(-R * 1.3, R * 0.6),
];

export const FINISH_SYMBOLS: readonly TechnicalSymbol[] = [
  tag("finish-floor", (k) => [k.circle(v(0, 0), R, "detail")], circle),
  tag("finish-wall", (k) => k.polygon(hexagon, "detail"), hexagon),
  tag("finish-ceiling", (k) => k.polygon(diamond, "detail"), diamond),
  tag("finish-baseboard", (k) => k.polygon(strip, "detail"), strip),
];
