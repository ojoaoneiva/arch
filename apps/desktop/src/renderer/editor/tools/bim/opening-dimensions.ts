/**
 * Reference dimensions while placing a door or window (M5B.13, design section 7 "Inserir
 * porta"): the clear stretches of wall on each side of the opening, measured along the face
 * opposite to where the leaves open, 55 cm out from it. A stretch shorter than 2 cm is left out.
 */
import { DEFAULT_TEXT_HEIGHT, type Vec2 } from "@grafita/core";
import { dimensionPrimitives, type DrawingPrimitive, type WallInfo } from "@grafita/views";
import { PREVIEW_SOURCE, type ToolContext } from "../tool.ts";
import type { Orientation } from "../../bim/opening-flip.ts";

/** Distance of the reference dimensions from the wall face (design: 55 cm). */
export const OPENING_DIMENSION_GAP = 550;
const SHORTEST = 20;

interface Placed {
  readonly wall: WallInfo;
  readonly position: number;
}

const along = (wall: WallInfo, p: Vec2): number =>
  (p.x - wall.props.start.x) * wall.dir.x + (p.y - wall.props.start.y) * wall.dir.y;

/** Where the face on `side` starts and ends along the axis (after the joins). */
const faceExtent = (wall: WallInfo, side: Orientation["side"]): readonly [number, number] => {
  const { startCap, endCap } = wall.shape;
  const start = side === "left" ? startCap.at(-1) : startCap[0];
  const end = side === "left" ? endCap[0] : endCap.at(-1);
  return [
    start === undefined ? 0 : along(wall, start),
    end === undefined ? wall.length : along(wall, end),
  ];
};

const pointOn = (wall: WallInfo, t: number, offset: number): Vec2 => ({
  x: wall.props.start.x + wall.dir.x * t - wall.dir.y * offset,
  y: wall.props.start.y + wall.dir.y * t + wall.dir.x * offset,
});

export const openingDimensions = (
  context: ToolContext,
  { wall, position }: Placed,
  width: number,
  where: Orientation,
): readonly DrawingPrimitive[] => {
  const side = where.side === "left" ? "right" : "left";
  const face = side === "left" ? wall.left : -wall.right;
  const [from, to] = faceExtent(wall, side);
  const offset = side === "left" ? OPENING_DIMENSION_GAP : -OPENING_DIMENSION_GAP;
  const stretches: readonly (readonly [number, number])[] = [
    [from, position - width / 2],
    [position + width / 2, to],
  ];
  return stretches
    .filter(([a, b]) => b - a >= SHORTEST)
    .flatMap(([a, b]) =>
      dimensionPrimitives(
        PREVIEW_SOURCE,
        {
          points: [pointOn(wall, a, face), pointOn(wall, b, face)],
          offset,
          textHeight: DEFAULT_TEXT_HEIGHT,
        },
        context.formatLength,
      ),
    );
};
