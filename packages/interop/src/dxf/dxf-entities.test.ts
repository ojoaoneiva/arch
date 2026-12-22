/** Entity readers on parser-shaped objects: placements, refusals and the body limit. */
import { describe, expect, it } from "vitest";
import { entityBodies, type Placement, type Walk } from "./dxf-entities.ts";
import { DXF_LIMITS, type ImportedBody } from "./dxf-types.ts";

const identity: Placement = { scale: 1, rotation: 0, dx: 0, dy: 0, mirrored: false };
const mirror: Placement = { ...identity, mirrored: true };

const walk = (bodies: ImportedBody[] = [], blocks: Walk["blocks"] = {}): Walk => ({
  blocks,
  bodies,
  skipped: new Map(),
  depth: 0,
});

const arc = {
  type: "ARC",
  center: { x: 0, y: 0 },
  radius: 2,
  startAngle: 0,
  endAngle: Math.PI / 2,
};
const text = { type: "TEXT", startPoint: { x: 1, y: 0 }, textHeight: 3, text: "A", rotation: 90 };

describe("DXF entities", () => {
  it("mirrors arcs and keeps their sweep counter-clockwise", () => {
    const w = walk();
    entityBodies([arc], mirror, w);
    const props = w.bodies[0]?.props as { startAngle: number; sweep: number };
    expect(props.sweep).toBeCloseTo(Math.PI / 2);
    expect(props.startAngle).toBeCloseTo(Math.PI / 2);
  });

  it("turns text with the placement and refuses incomplete or non-finite entities", () => {
    const w = walk();
    const turned: Placement = { ...identity, rotation: Math.PI / 2 };
    entityBodies(
      [
        text,
        { type: "TEXT", text: "no position", textHeight: 1 },
        { type: "CIRCLE", center: { x: 0, y: Number.NaN }, radius: 1 },
        { ...arc, endAngle: 0 },
        { type: 42 },
        { type: "LINE", vertices: [{ x: 0, y: 0 }] },
      ],
      turned,
      w,
    );
    expect(w.bodies).toHaveLength(1);
    expect(w.bodies[0]?.props).toMatchObject({ position: { y: 1 } });
    expect((w.bodies[0]?.props as { rotation: number }).rotation).toBeCloseTo(Math.PI);
    expect(Object.fromEntries(w.skipped)).toEqual({ TEXT: 1, CIRCLE: 1, ARC: 1, "": 1, LINE: 1 });
  });

  it("stops at the body limit, also inside a block", () => {
    const full = walk(new Array<ImportedBody>(DXF_LIMITS.bodies));
    expect(entityBodies([arc], identity, full)).toBe(false);
    const nearlyFull = walk(new Array<ImportedBody>(DXF_LIMITS.bodies - 1), {
      B: { entities: [arc, arc] },
    });
    const insert = { type: "INSERT", name: "B", position: { x: 0, y: 0 } };
    expect(entityBodies([insert, arc], identity, nearlyFull)).toBe(false);
  });

  it("closes bulged polylines and keeps open ones open", () => {
    const w = walk();
    const vertices = [
      { x: 0, y: 0, bulge: 1 },
      { x: 2, y: 0 },
      { x: 2, y: 2, bulge: 0.5 },
    ];
    entityBodies(
      [
        { type: "LWPOLYLINE", vertices, shape: true },
        { type: "POLYLINE", vertices, shape: false },
      ],
      identity,
      w,
    );
    const [closed, open] = w.bodies.map((b) => b.props as { points: unknown[]; closed: boolean });
    expect(closed?.closed).toBe(true);
    expect(closed?.points).toHaveLength(3 + 7 + 7);
    expect(open?.closed).toBe(false);
    expect(open?.points).toHaveLength(3 + 7);
  });

  it("refuses malformed entities and inserts, and nests mirrored inserts", () => {
    const w = walk([], { B: { entities: [arc] }, E: {} });
    entityBodies(
      [
        { type: "LWPOLYLINE", vertices: "x" },
        { type: "ARC", center: { x: 0, y: 0 } },
        { type: "TEXT", text: 3 },
        { type: "INSERT", position: { x: 0, y: 0 } },
        { type: "INSERT", name: "E", position: { x: 0, y: 0 } },
        { type: "INSERT", name: "B", position: { x: 5, y: 0 }, xScale: 2, yScale: -2 },
        {
          type: "LWPOLYLINE",
          vertices: [
            { x: 0, y: 0, bulge: 1 },
            { x: 0, y: 0 },
          ],
        },
      ],
      mirror,
      w,
    );
    expect(Object.fromEntries(w.skipped)).toEqual({ LWPOLYLINE: 1, ARC: 1, TEXT: 1, INSERT: 1 });
    expect(w.bodies).toHaveLength(2);
    expect(w.bodies[0]).toMatchObject({ kind: "arc", props: { radius: 4 } });
    expect(w.bodies[1]?.props).toMatchObject({
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 0 },
      ],
    });
  });
});
