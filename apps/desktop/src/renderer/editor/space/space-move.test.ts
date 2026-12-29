import { WALL, type Vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import type { EditorSession } from "../editor-session.ts";
import { SPACE_HINTS } from "./space-parts.ts";
import { elementsOf, pointing, roomSession } from "./space-testing.ts";

const startOf = (session: EditorSession, id: string): Vec2 =>
  session.document.model().elements.get(id as never)?.props["start"] as Vec2;
const propOf = (session: EditorSession, id: string, key: string): unknown =>
  session.document.model().elements.get(id as never)?.props[key];

describe("moving in the 3D view (M10.7, M10.8)", () => {
  it("takes the element under the click and moves it on the plane, one undo step", () => {
    const { session, wall } = roomSession();
    session.activateTool("move");
    session.space.click(pointing({ at: { x: 3000, y: 0, z: 2700 }, source: wall.id }));
    expect(session.state().selection).toEqual(new Set([wall.id]));
    session.space.move(pointing({ at: { x: 3000, y: -1500, z: 2700 } }), false);
    expect(session.state().hintKey).toBe(SPACE_HINTS.move);
    expect(session.state().space.readout).toBeDefined();
    const ghost = session.space.ghostSolids({});
    // The door goes with its wall in the preview; the model is untouched.
    expect(new Set(ghost.map((s) => s.source)).size).toBe(2);
    expect(startOf(session, wall.id)).toEqual({ x: 0, y: 0 });
    session.space.click(pointing({ at: { x: 3000, y: -1500, z: 2700 } }));
    expect(startOf(session, wall.id)).toEqual({ x: 0, y: -1500 });
    expect(session.state().space).toMatchObject({ ghost: undefined, guide: undefined });
    session.undo();
    expect(startOf(session, wall.id)).toEqual({ x: 0, y: 0 });
  });

  it("locks to an axis with the arrows and reads the typed distance along it", () => {
    const { session, wall } = roomSession();
    session.activateTool("move");
    expect(session.space.lock("x")).toBe(false);
    session.space.click(pointing({ at: { x: 3000, y: 0, z: 0 }, source: wall.id }));
    const diagonal = pointing({ at: { x: 2100, y: -800, z: 0 } });
    session.space.move(diagonal, false);
    expect(session.space.lock("x")).toBe(true);
    expect(session.state().space.guide).toMatchObject({ axis: "x", b: { y: 0 } });
    expect(session.space.lock("x")).toBe(true);
    expect(session.state().space.guide?.axis).toBeUndefined();
    session.space.lock("x");
    expect(session.typed("1000")).toBe(true);
    expect(startOf(session, wall.id)).toEqual({ x: -1000, y: 0 });
  });

  it("lifts along Z: a wall's base goes up, in centimetres or as typed", () => {
    const { session, wall } = roomSession();
    const seen = (z: number) =>
      pointing({ from: { x: 3000, y: -9000, z: 1000 }, at: { x: 3000, y: 0, z } });
    session.select([wall.id]);
    session.activateTool("move");
    session.space.click({
      ...seen(0),
      hit: pointing({ at: { x: 3000, y: 0, z: 0 }, source: wall.id }).hit,
    });
    session.space.move(seen(500), false);
    session.space.lock("z");
    session.space.click(seen(503));
    expect(propOf(session, wall.id, "baseOffset")).toBe(500);
    session.undo();
    expect(propOf(session, wall.id, "baseOffset")).toBe(0);
    session.space.click({
      ...seen(0),
      hit: pointing({ at: { x: 3000, y: 0, z: 0 }, source: wall.id }).hit,
    });
    session.space.move(seen(300), false);
    session.space.lock("z");
    expect(session.typed("1234")).toBe(true);
    expect(propOf(session, wall.id, "baseOffset")).toBe(1234);
  });

  it("slides a door along its wall, and copies with Copiar", () => {
    const { session, wall, door } = roomSession();
    const before = Number(door.props["position"]);
    session.activateTool("move");
    session.space.click(pointing({ at: { x: 2000, y: 0, z: 1000 }, source: door.id }));
    session.space.click(pointing({ at: { x: 3100, y: -900, z: 1000 } }));
    expect(propOf(session, door.id, "position")).toBeCloseTo(before + 1100);
    session.select([wall.id]);
    session.activateTool("copy");
    session.space.click(pointing({ at: { x: 3000, y: 0, z: 0 }, source: wall.id }));
    session.space.click(pointing({ at: { x: 3000, y: -3000, z: 0 } }));
    expect(elementsOf(session, WALL)).toHaveLength(5);
  });

  it("turns the element under the click around its own centre", () => {
    const { session, wall } = roomSession();
    session.activateTool("rotate");
    session.space.click(pointing({ at: { x: 1000, y: 0, z: 2000 }, source: wall.id }));
    session.space.click(pointing({ at: { x: 3000, y: 5000, z: 2000 } }));
    expect(startOf(session, wall.id).x).toBeCloseTo(3000);
  });

  it("drags the selected element with Selecionar, and Esc gives the drag up", () => {
    const { session, wall } = roomSession();
    const from = pointing({ at: { x: 2500, y: 0, z: 100 }, source: wall.id });
    expect(session.space.down(from)).toBe(false);
    session.space.click(from);
    expect(session.space.down(from)).toBe(true);
    session.space.move(pointing({ at: { x: 2500, y: -700, z: 100 } }), true);
    expect(session.state().space.ghost).toBeDefined();
    expect(session.escape()).toBe(true);
    expect(startOf(session, wall.id)).toEqual({ x: 0, y: 0 });
    session.space.down(from);
    session.space.move(pointing({ at: { x: 2500, y: -700, z: 100 } }), true);
    session.space.drop(pointing({ at: { x: 2500, y: -700, z: 100 } }));
    expect(startOf(session, wall.id)).toEqual({ x: 0, y: -700 });
    expect(session.state().selection).toEqual(new Set([wall.id]));
    // Selecionar is back: a click picks again.
    session.space.click(pointing({ at: { x: 9000, y: 0, z: 0 } }));
    expect(session.state().selection.size).toBe(0);
  });

  it("tells a drawing tool works on the plan, and an empty click picks nothing", () => {
    const { session, wall } = roomSession();
    session.activateTool("line");
    session.space.click(pointing({ at: { x: 0, y: 0, z: 0 }, source: wall.id }));
    expect(session.state().hintKey).toBe(SPACE_HINTS.planOnly);
    session.activateTool("move");
    session.space.click(pointing({ at: { x: 9000, y: 0, z: 0 } }));
    expect(session.state().hintKey).toBe(SPACE_HINTS.nothing);
  });
});

describe("grips in the 3D view (M10.9)", () => {
  it("drags a wall's top to a height, and types it exactly", () => {
    const { session, wall } = roomSession();
    session.select([wall.id]);
    const { grips } = session.state().space;
    expect(grips).toHaveLength(3);
    const top = grips[2];
    if (top === undefined) throw new Error("grip");
    const eye = { x: top.x, y: top.y - 9000, z: top.z };
    const seen = (dz: number) => pointing({ from: eye, at: { ...top, z: top.z + dz } });
    const height = Number(wall.props["height"]);
    expect(session.space.down(seen(0))).toBe(true);
    session.space.move(seen(204), true);
    expect(session.space.ghostSolids({}).length).toBeGreaterThan(0);
    session.space.drop(seen(204));
    expect(propOf(session, wall.id, "height")).toBe(height + 200);
    session.undo();
    session.space.down(seen(0));
    session.space.move(seen(100), true);
    expect(session.typed("2345")).toBe(true);
    expect(propOf(session, wall.id, "height")).toBe(2345);
  });

  it("stretches the wall's start and keeps its door in place", () => {
    const { session, wall, door } = roomSession();
    session.select([wall.id]);
    const index = startOf(session, wall.id).x === 0 ? 0 : 1;
    const grip = session.state().space.grips[index];
    if (grip === undefined) throw new Error("grip");
    const x = startOf(session, wall.id).x + (propOf(session, door.id, "position") as number);
    session.space.down(pointing({ at: grip }));
    session.space.move(pointing({ at: { ...grip, x: grip.x - 1000 } }), true);
    session.space.drop(pointing({ at: { ...grip, x: grip.x - 1000 } }));
    expect(startOf(session, wall.id).x).toBeCloseTo(-1000);
    const after = startOf(session, wall.id).x + (propOf(session, door.id, "position") as number);
    expect(after).toBeCloseTo(x);
  });

  it("widens a door from one side: the other stays", () => {
    const { session, door } = roomSession();
    session.select([door.id]);
    const [, right] = session.state().space.grips;
    if (right === undefined) throw new Error("grip");
    const left = Number(door.props["position"]) - Number(door.props["width"]) / 2;
    session.space.down(pointing({ at: right }));
    session.space.move(pointing({ at: { ...right, x: right.x + 200 } }), true);
    session.space.drop(pointing({ at: { ...right, x: right.x + 200 } }));
    expect(propOf(session, door.id, "width")).toBe(Number(door.props["width"]) + 200);
    const [position, width] = ["position", "width"].map((k) => Number(propOf(session, door.id, k)));
    expect((position ?? 0) - (width ?? 0) / 2).toBeCloseTo(left);
  });
});
