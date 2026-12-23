/**
 * Plan of finishes (M3.8, board E01): each room shows its finish codes in a 2 × 2 box (floor,
 * wall / ceiling, baseboard) and a baseboard line just inside its walls. The legend with the
 * quantities is in legends.ts.
 */
import type { Element, ElementId, Model, RoomFinishes, RoomProps, Vec2 } from "@grafita/core";
import { signedArea } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { roomRegion } from "../bim/room-region.ts";

const CELL = { w: 190, h: 120 };
const CODE_HEIGHT = 60;
const BASEBOARD_INSET = 45;

const lineOf = (
  source: ElementId,
  a: Vec2,
  b: Vec2,
  style: "detail" | "note",
): DrawingPrimitive => ({
  kind: "line",
  source,
  a,
  b,
  style,
});

/**
 * The ring moved `d` mm inwards. Geometry note: each edge is shifted along its inward normal
 * and consecutive shifted edges are intersected; parallel neighbours keep the shifted corner.
 */
export const insetRing = (ring: readonly Vec2[], d: number): Vec2[] => {
  const ccw = signedArea(ring) >= 0 ? ring : [...ring].reverse();
  const n = ccw.length;
  const shifted = ccw.map((a, i) => {
    const b = ccw[(i + 1) % n] as Vec2;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / l;
    const ny = (b.x - a.x) / l;
    return { a: { x: a.x + nx * d, y: a.y + ny * d }, b: { x: b.x + nx * d, y: b.y + ny * d } };
  });
  return shifted.map((cur, i) => {
    const prev = shifted[(i - 1 + n) % n] as typeof cur;
    const r = { x: prev.b.x - prev.a.x, y: prev.b.y - prev.a.y };
    const s = { x: cur.b.x - cur.a.x, y: cur.b.y - cur.a.y };
    const den = r.x * s.y - r.y * s.x;
    if (Math.abs(den) < 1e-9) return cur.a;
    const t = ((cur.a.x - prev.a.x) * s.y - (cur.a.y - prev.a.y) * s.x) / den;
    return { x: prev.a.x + r.x * t, y: prev.a.y + r.y * t };
  });
};

/** The 2 × 2 grid of a room's finish codes, its top left corner at `o`. */
const codeBox = (source: ElementId, o: Vec2, f: RoomFinishes): DrawingPrimitive[] => {
  const w = 2 * CELL.w;
  const h = 2 * CELL.h;
  const ring = [o, { x: o.x + w, y: o.y }, { x: o.x + w, y: o.y - h }, { x: o.x, y: o.y - h }];
  const out: DrawingPrimitive[] = [{ kind: "fill", source, ring, tone: "paper", style: "detail" }];
  for (let i = 0; i <= 2; i += 1) {
    out.push(
      lineOf(
        source,
        { x: o.x, y: o.y - i * CELL.h },
        { x: o.x + w, y: o.y - i * CELL.h },
        "detail",
      ),
    );
    out.push(
      lineOf(
        source,
        { x: o.x + i * CELL.w, y: o.y },
        { x: o.x + i * CELL.w, y: o.y - h },
        "detail",
      ),
    );
  }
  const cells: [string | undefined, number, number][] = [
    [f.floor, 0, 0],
    [f.wall, 1, 0],
    [f.ceiling, 0, 1],
    [f.baseboard, 1, 1],
  ];
  for (const [code, col, row] of cells) {
    if (code === undefined || code === "") continue;
    const at = { x: o.x + (col + 0.5) * CELL.w, y: o.y - (row + 0.5) * CELL.h - CODE_HEIGHT / 2 };
    out.push({
      kind: "text",
      source,
      position: at,
      text: code,
      height: CODE_HEIGHT,
      rotation: 0,
      align: "center",
      style: "detail",
    });
  }
  return out;
};

/** The finish code box of a room under its name, and its baseboard line. */
export const roomFinishPrimitives = (model: Model, room: Element): DrawingPrimitive[] => {
  const p = room.props as unknown as RoomProps;
  const f = p.finishes;
  if (f === undefined) return [];
  const out = codeBox(room.id, { x: p.seed.x - CELL.w, y: p.seed.y - 300 }, f);
  const region = roomRegion(model, room);
  if (f.baseboard !== undefined && f.baseboard !== "" && region !== undefined) {
    const inner = insetRing(region, BASEBOARD_INSET);
    inner.forEach((a, i) =>
      out.push(lineOf(room.id, a, inner[(i + 1) % inner.length] as Vec2, "note")),
    );
  }
  return out;
};
