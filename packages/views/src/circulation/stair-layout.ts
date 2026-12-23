/**
 * Where the treads and the landing of a stair fall (M5.2). Every horizontal surface of the
 * stair is either a tread or the landing; a stair of R risers has R - 1 of them, the last riser
 * reaching the floor above. Each flight is a strip of treads `tread` deep and `width` wide,
 * measured from the middle of its first edge along its direction:
 *
 *   straight   one flight along the stair's direction;
 *   L          flight 1, a square landing, then flight 2 turned 90° to the `turn` side;
 *   U          flight 1, a landing across both flights (with a 100 mm gap between them), then
 *              flight 2 coming back alongside the first.
 */
import { vec2, type StairProps, type Vec2 } from "@grafita/core";

export const U_GAP = 100;

export interface StairSurface {
  readonly ring: readonly Vec2[];
  /** Height of its top above the stair's base. */
  readonly z: number;
}

export interface StairLayout {
  readonly treads: readonly StairSurface[];
  readonly landing?: StairSurface | undefined;
  /** The walking line, from the first tread to the last (the arrow points up). */
  readonly path: readonly Vec2[];
}

const add = (a: Vec2, b: Vec2, k = 1): Vec2 => vec2(a.x + b.x * k, a.y + b.y * k);

/** The rectangle from `a` to `a + dir·length`, `width` wide across. */
const strip = (a: Vec2, dir: Vec2, length: number, width: number): readonly Vec2[] => {
  const across = vec2(-dir.y * (width / 2), dir.x * (width / 2));
  const b = add(a, dir, length);
  return [add(a, across, -1), add(b, across, -1), add(b, across), add(a, across)];
};

interface Flight {
  readonly start: Vec2;
  readonly dir: Vec2;
  readonly count: number;
  readonly firstZ: number;
}

const flight = ({ start, dir, count, firstZ }: Flight, props: StairProps): StairSurface[] =>
  Array.from({ length: count }, (_, k) => ({
    ring: strip(add(start, dir, k * props.tread), dir, props.tread, props.width),
    z: firstZ + k * props.riserHeight,
  }));

const straight = (p: StairProps, dir: Vec2): StairLayout => {
  const count = p.risers - 1;
  return {
    treads: flight({ start: p.start, dir, count, firstZ: p.riserHeight }, p),
    path: [add(p.start, dir, p.tread / 2), add(p.start, dir, (count - 0.5) * p.tread)],
  };
};

/** Flight 1 ends here; the landing comes next at this height. */
const turning = (p: StairProps, dir: Vec2, side: Vec2): StairLayout => {
  const first = Math.max(1, p.firstFlight ?? Math.floor(p.risers / 2)) - 1;
  const second = Math.max(0, p.risers - 2 - first);
  const end = add(p.start, dir, first * p.tread);
  const landingZ = (first + 1) * p.riserHeight;
  const isU = p.shape === "u";
  const across = isU ? p.width + U_GAP : p.width / 2;
  const landing = isU
    ? strip(add(end, side, across / 2), dir, p.width, 2 * p.width + U_GAP)
    : strip(end, dir, p.width, p.width);
  const start2 = isU ? add(end, side, across) : add(add(end, dir, p.width / 2), side, p.width / 2);
  const dir2 = isU ? vec2(-dir.x, -dir.y) : side;
  const middle = add(add(end, dir, p.width / 2), side, isU ? across / 2 : 0);
  return {
    treads: [
      ...flight({ start: p.start, dir, count: first, firstZ: p.riserHeight }, p),
      ...flight({ start: start2, dir: dir2, count: second, firstZ: landingZ + p.riserHeight }, p),
    ],
    landing: { ring: landing, z: landingZ },
    path: [
      add(p.start, dir, p.tread / 2),
      middle,
      add(start2, dir2, Math.max(0, second - 0.5) * p.tread),
    ],
  };
};

export const stairLayout = (p: StairProps): StairLayout => {
  const dir = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const sign = p.turn === "left" ? 1 : -1;
  const side = vec2(-dir.y * sign, dir.x * sign);
  return p.shape === "straight" ? straight(p, dir) : turning(p, dir, side);
};
