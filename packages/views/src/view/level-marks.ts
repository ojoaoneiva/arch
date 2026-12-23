/**
 * Level marks of a section or elevation (M3.1): a thin line at each level's height across the
 * drawing, with the level's name and elevation in metres at the right end.
 */
import type { ElementId, Model } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { ViewFormat } from "./view-format.ts";

const OVERHANG = 600;

/** "+" above zero, "±" at zero; a negative value brings its own minus. */
export const signOf = (z: number): string => {
  if (z > 0) return "+";
  return z === 0 ? "±" : "";
};

export const levelMarks = (
  model: Model,
  drawn: readonly DrawingPrimitive[],
  format: ViewFormat,
): DrawingPrimitive[] => {
  const xs = drawn.flatMap((p) => {
    if (p.kind === "line") return [p.a.x, p.b.x];
    return p.kind === "fill" ? p.ring.map((q) => q.x) : [];
  });
  if (xs.length === 0) return [];
  const from = Math.min(...xs) - OVERHANG;
  const to = Math.max(...xs) + OVERHANG;
  return [...model.levels.values()].flatMap((level) => {
    const source = level.id as unknown as ElementId;
    const z = level.elevation;
    const value = `${signOf(z)}${format.decimal(z / 1000, 2)}`;
    return [
      { kind: "line", source, a: { x: from, y: z }, b: { x: to, y: z }, style: "dimension" },
      {
        kind: "line",
        source,
        a: { x: to, y: z },
        b: { x: to + 120, y: z + 120 },
        style: "dimension",
      },
      {
        kind: "text",
        source,
        position: { x: to + 160, y: z + 40 },
        text: `${level.name} ${value}`,
        height: 90,
        rotation: 0,
        align: "left",
        style: "detail",
      },
    ] satisfies DrawingPrimitive[];
  });
};
