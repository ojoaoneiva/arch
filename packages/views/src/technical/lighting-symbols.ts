/** Luminaires of the technical library (M3.9, board "Símbolos técnicos"): plan mm at 1:50. */
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { v, type Kit } from "./symbol-kit.ts";
import type { SymbolInput, TechnicalSymbol } from "./symbol-types.ts";

const square = [v(-100, -100), v(100, -100), v(100, 100), v(-100, 100)];

const linear =
  (kind: "track" | "strip" | "profile") =>
  (k: Kit, input: SymbolInput): DrawingPrimitive[] => {
    const half = (input.length ?? 1000) / 2;
    if (kind === "strip") return [k.line(v(-half, 0), v(half, 0))];
    const gap = kind === "track" ? 30 : 18;
    const out = [k.line(v(-half, -gap), v(half, -gap)), k.line(v(-half, gap), v(half, gap))];
    if (kind === "track") {
      out.push(k.line(v(-half, -gap), v(-half, gap)), k.line(v(half, -gap), v(half, gap)));
    }
    return out;
  };

export const LIGHTING_SYMBOLS: readonly TechnicalSymbol[] = [
  {
    id: "spot-square",
    system: "lighting",
    onWall: false,
    label: v(170, 150),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.fill(square, "paper"),
      ...k.polygon(square),
      k.circle(v(0, 0), 60),
      k.line(v(-90, 0), v(90, 0)),
      k.line(v(0, -90), v(0, 90)),
    ],
  },
  {
    id: "spot-round",
    system: "lighting",
    onWall: false,
    label: v(150, 130),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.disc(v(0, 0), 80, "paper"),
      k.circle(v(0, 0), 80),
      k.line(v(-110, 0), v(110, 0)),
      k.line(v(0, -110), v(0, 110)),
    ],
  },
  {
    id: "pendant",
    system: "lighting",
    onWall: false,
    label: v(170, 150),
    draw: (k: Kit): readonly DrawingPrimitive[] => [
      k.disc(v(0, 0), 110, "paper"),
      k.circle(v(0, 0), 110),
      k.disc(v(0, 0), 35, "electrical"),
    ],
  },
  {
    id: "panel-light",
    system: "lighting",
    onWall: false,
    label: v(230, 200),
    draw: (k: Kit): readonly DrawingPrimitive[] => {
      const outer = [v(-150, -150), v(150, -150), v(150, 150), v(-150, 150)];
      const inner = [v(-110, -110), v(110, -110), v(110, 110), v(-110, 110)];
      return [k.fill(outer, "paper"), ...k.polygon(outer), ...k.polygon(inner)];
    },
  },
  {
    id: "sconce",
    system: "lighting",
    onWall: true,
    label: v(200, 130),
    draw: (k: Kit): readonly DrawingPrimitive[] => {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const t = -Math.PI / 2 + (Math.PI * i) / 8;
        return v(100 * Math.cos(t), 100 * Math.sin(t));
      });
      return [...k.polygon(arc), k.line(v(0, 0), v(100, 0))];
    },
  },
  {
    id: "supply",
    system: "lighting",
    onWall: false,
    label: v(150, 110),
    draw: (k: Kit): readonly DrawingPrimitive[] => {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const t = Math.PI + (Math.PI * i) / 8;
        return v(80 * Math.cos(t), 80 * Math.sin(t) + 20);
      });
      return [
        ...arc.slice(1).map((p, i) => k.line(arc[i] ?? p, p)),
        k.disc(v(0, 0), 22, "electrical"),
      ];
    },
  },
  { id: "track", system: "lighting", onWall: false, label: v(0, 130), draw: linear("track") },
  { id: "led-strip", system: "lighting", onWall: false, label: v(0, 110), draw: linear("strip") },
  { id: "profile", system: "lighting", onWall: false, label: v(0, 110), draw: linear("profile") },
];
