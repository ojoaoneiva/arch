/**
 * Plants of a maquette (M10.16): a ball on a stick, as modelmakers do, filling the room of the
 * library's plant. A low plant is only the ball, standing on the ground.
 *
 * The ball is a sphere of rings and sectors squeezed to the plant's width, depth and height (an
 * ellipsoid): a point at latitude u and longitude v is (cos u · cos v, cos u · sin v, sin u)
 * times the three half sizes.
 */
import { extrude, type Mesh } from "@grafita/geometry";
import type { Solid } from "../solids/solids.ts";

const RINGS = 14;
const SECTORS = 28;
/** Taller than this it has a stick. */
const TREE = 2500;
/** The crown's share of a tree's height. */
const CROWN = 0.62;
const STICK = 70;

interface Room {
  readonly low: readonly number[];
  readonly high: readonly number[];
}

const roomOf = ({ positions: p }: Mesh): Room => {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  p.forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3] ?? v, v);
    high[i % 3] = Math.max(high[i % 3] ?? v, v);
  });
  return { low, high };
};

const ball = (centre: readonly number[], half: readonly number[]): Mesh => {
  const positions: number[] = [];
  for (let r = 0; r <= RINGS; r += 1)
    for (let s = 0; s < SECTORS; s += 1) {
      const [u, v] = [(r / RINGS - 0.5) * Math.PI, (s / SECTORS) * 2 * Math.PI];
      const unit = [Math.cos(u) * Math.cos(v), Math.cos(u) * Math.sin(v), Math.sin(u)];
      positions.push(...unit.map((c, i) => (centre[i] ?? 0) + c * (half[i] ?? 0)));
    }
  const indices: number[] = [];
  for (let r = 0; r < RINGS; r += 1)
    for (let s = 0; s < SECTORS; s += 1) {
      const [a, b] = [r * SECTORS + s, r * SECTORS + ((s + 1) % SECTORS)];
      indices.push(a, b, b + SECTORS, a, b + SECTORS, a + SECTORS);
    }
  return { positions, indices };
};

const stick = (x: number, y: number, z0: number, z1: number): Mesh =>
  extrude(
    [
      { x: x - STICK, y: y - STICK },
      { x: x + STICK, y: y - STICK },
      { x: x + STICK, y: y + STICK },
      { x: x - STICK, y: y + STICK },
    ],
    z0,
    z1,
  );

/** The plant's stand-in volume as pieces of a maquette. */
export const ballTree = (plant: Solid): Solid[] => {
  const { low, high } = roomOf(plant.mesh);
  const [x0 = 0, y0 = 0, z0 = 0] = low;
  const [x1 = 0, y1 = 0, z1 = 0] = high;
  const height = z1 - z0;
  const tall = height > TREE;
  const half = (height * (tall ? CROWN : 1)) / 2;
  const [x, y, z] = [(x0 + x1) / 2, (y0 + y1) / 2, z1 - half];
  const crown = { ...plant, mesh: ball([x, y, z], [(x1 - x0) / 2, (y1 - y0) / 2, half]) };
  return tall ? [crown, { ...plant, material: "frame", mesh: stick(x, y, z0, z) }] : [crown];
};
