/**
 * The parts an entourage figure is made of (M10.27): limbs and heads as rounded shapes that the
 * figure unites into one silhouette. A limb is a chain of circles, each joined to the next by
 * their common hull, so an arm thins from the shoulder to the wrist and bends at the elbow.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { joinRings, type Ring } from "@grafita/geometry";
import type { Figure } from "./figure.ts";

/** x, y and radius in millimetres. */
export type Joint = readonly [number, number, number];

const TURN = 14;

const circle = ([x, y, r]: Joint, ry = r, turn = TURN): Vec2[] =>
  Array.from({ length: turn }, (_, i) => {
    const t = (2 * Math.PI * i) / turn;
    return vec2(x + r * Math.cos(t), y + ry * Math.sin(t));
  });

/** An ellipse: a head, or shoulders seen from above. */
export const ellipse = (x: number, y: number, rx: number, ry: number): Ring =>
  circle([x, y, rx], ry, 2 * TURN);

const turns = (a: Vec2, b: Vec2, c: Vec2): number =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Half of a convex hull: points sorted along x, keeping only left turns. */
const chain = (sorted: readonly Vec2[]): Vec2[] => {
  const out: Vec2[] = [];
  for (const p of sorted) {
    while (out.length >= 2 && turns(out.at(-2) as Vec2, out.at(-1) as Vec2, p) <= 0) out.pop();
    out.push(p);
  }
  return out.slice(0, -1);
};

const hull = (points: readonly Vec2[]): Ring => {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  return [...chain(sorted), ...chain([...sorted].reverse())];
};

export const limb = (...joints: readonly Joint[]): Ring[] =>
  joints.slice(1).map((to, i) => hull([...circle(joints[i] as Joint), ...circle(to)]));

/** A part with straight sides: a coat, a skirt, a bag. */
export const panel = (...points: readonly (readonly [number, number])[]): Ring =>
  points.map(([x, y]) => vec2(x, y));

export const mirroredPart = (rings: readonly Ring[]): Ring[] =>
  rings.map((ring) => ring.map((p) => vec2(-p.x, p.y)).reverse());

export const movedPart = (rings: readonly Ring[], dx: number, scale = 1): Ring[] =>
  rings.map((ring) => ring.map((p) => vec2(p.x * scale + dx, p.y * scale)));

/** Each group of parts as one silhouette, the later ones over the earlier. */
export const silhouette = (...groups: readonly (readonly Ring[])[]): Figure =>
  groups.map((parts) => ({ family: "person", step: 0, shapes: joinRings(parts) }));
