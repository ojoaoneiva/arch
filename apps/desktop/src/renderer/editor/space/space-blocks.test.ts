import { seriesOf, WALL, type LevelId } from "@grafita/core";
import { createSolidRegistry, BIM_SOLIDS, deriveSolids } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { shownFilter } from "../bim/view3d-options.ts";
import type { EditorSession } from "../editor-session.ts";
import { modelProject } from "../model-project/model-project.ts";
import { copiesOf, fadedOutside } from "./blocks.ts";
import { paintTarget } from "./paint-target.ts";
import { SPACE_HINTS } from "./space-parts.ts";
import { elementsOf, groupOfTwo, openSession, pointing, roomSession } from "./space-testing.ts";

const SOLIDS = createSolidRegistry(BIM_SOLIDS);

/** The building's pavimento tipo: a wall of it and the third floor. */
const tipo = () => {
  const { session } = openSession(modelProject("Edifício"));
  const model = session.document.model();
  const source = [...model.levels.keys()].find((id) => seriesOf(model, id).length > 0) as LevelId;
  const floors = [source, ...seriesOf(model, source)];
  const wall = elementsOf(session, WALL).find((w) => w.levelId === source);
  const third = floors[2];
  if (wall === undefined || third === undefined) throw new Error("setup");
  return { session, wall, third, floors };
};

const facesOf = (session: EditorSession, color: string) =>
  deriveSolids(session.document.model(), SOLIDS).filter((s) => s.color?.join() === color);

describe("entering a block in the 3D view (M10.10)", () => {
  it("picks the whole floor, enters by two clicks, edits every copy and leaves", () => {
    const { session, wall, third, floors } = tipo();
    const on = pointing({ at: { x: 0, y: 0, z: 0 }, source: wall.id, level: third });
    session.space.click(on);
    expect(session.state().space.blocks).toEqual({ picked: third });
    expect(session.state().selection.size).toBe(0);
    expect(session.state().hintKey).toBe(SPACE_HINTS.enter);
    session.space.enter(on);
    session.space.click(on);
    expect(session.state().space.blocks).toEqual({ level: third });
    expect(session.state().selection).toEqual(new Set([wall.id]));

    const model = session.document.model();
    const solids = fadedOutside(deriveSolids(model, SOLIDS), model, session.state().space.blocks);
    expect(solids.filter((s) => s.faded !== true).every((s) => s.level === third)).toBe(true);

    // One edit, every copy: the element is kept once (ADR-055).
    const tops = () =>
      deriveSolids(session.document.model(), SOLIDS)
        .filter((s) => s.source === wall.id && s.material === "wall" && s.skin !== true)
        .map((s) => Math.max(...s.mesh.positions.filter((_v, i) => i % 3 === 2)));
    const before = new Set(tops()).size;
    const grip = session.state().space.grips[2];
    if (grip === undefined) throw new Error("grip");
    const eye = { x: grip.x, y: grip.y - 9000, z: grip.z };
    session.space.down(pointing({ from: eye, at: grip }));
    session.space.move(pointing({ from: eye, at: { ...grip, z: grip.z - 500 } }), true);
    session.space.drop(pointing({ from: eye, at: { ...grip, z: grip.z - 500 } }));
    expect(before).toBeGreaterThanOrEqual(floors.length);
    expect(session.document.model().elements.get(wall.id)?.props["height"]).toBe(
      Number(wall.props["height"]) - 500,
    );

    session.space.click(pointing({ at: { x: -90_000, y: 0, z: 0 } }));
    expect(session.state().space.blocks).toEqual({});
  });

  it("leaves with Esc, after the selection", () => {
    const { session, wall, third } = tipo();
    const on = pointing({ at: { x: 0, y: 0, z: 0 }, source: wall.id, level: third });
    session.space.enter(on);
    session.space.click(on);
    expect(session.escape()).toBe(true);
    expect(session.state()).toMatchObject({ space: { blocks: { level: third } } });
    expect(session.escape()).toBe(true);
    expect(session.state().space.blocks).toEqual({});
    expect(session.escape()).toBe(false);
  });

  it("asks to enter before moving or painting in a closed floor", () => {
    const { session, wall, third } = tipo();
    const on = pointing({ at: { x: 0, y: 0, z: 0 }, source: wall.id, level: third });
    for (const tool of ["move", "materials"]) {
      session.activateTool(tool);
      session.space.click(on);
      expect(session.state().hintKey).toBe(SPACE_HINTS.enter);
    }
    expect(session.state().canUndo).toBe(false);
  });

  it("selects a group whole, then its elements one by one inside it", () => {
    const { session, door, wall } = roomSession();
    const other = groupOfTwo(session, wall, "00000000-0000-4000-8000-0000000000aa");
    const mate = groupOfTwo(session, wall, "00000000-0000-4000-8000-0000000000aa");
    const on = pointing({ at: { x: 0, y: 0, z: 0 }, source: other });
    session.space.click(on);
    expect(session.state().selection).toEqual(new Set([other, mate]));
    session.space.enter(on);
    expect(session.state().selection).toEqual(new Set([other]));
    session.space.leave();
    session.space.click(pointing({ at: { x: 0, y: 0, z: 0 }, source: door.id }));
    expect(session.state().selection).toEqual(new Set([door.id]));
  });
});

describe("the isolated level (M10.20)", () => {
  it("shows one level without its lid and counts as entered", () => {
    const { session, third } = tipo();
    const model = session.document.model();
    const filter = shownFilter(model, { level: third, explode: 6000 }, undefined);
    const solids = deriveSolids(model, SOLIDS, filter);
    expect(new Set(solids.map((s) => s.level))).toEqual(new Set([third]));
    expect(solids.some((s) => s.material === "ceiling")).toBe(false);
    session.space.setScene({ isolated: third, explode: undefined });
    expect(session.state().space.blocks).toEqual({ level: third });
    expect(session.space.leave()).toBe(false);
    session.space.setScene({ isolated: undefined, explode: undefined });
    expect(session.state().space.blocks).toEqual({});
  });

  it("draws a repetition as its source, only higher", () => {
    const { session, floors } = tipo();
    const model = session.document.model();
    const alone = (level: LevelId | undefined) =>
      deriveSolids(model, SOLIDS, shownFilter(model, { level }, undefined)).map((s) => [
        s.source,
        s.material,
        s.mesh.positions.filter((_value, i) => i % 3 !== 2),
      ]);
    expect(alone(floors[3])).toEqual(alone(floors[0]));
  });

  it("shows every level when the isolated one no longer exists", () => {
    const model = openSession().session.document.model();
    expect(shownFilter(model, { level: "gone" as LevelId, explode: 1 }, undefined)).toEqual({
      phases: undefined,
      explode: 1,
    });
  });
});

describe("the paint bucket (M10.11 to M10.13)", () => {
  const inside = { x: 0, y: 1, z: 0 };
  const outside = { x: 0, y: -1, z: 0 };

  it("paints one wall from inside, all with Shift, and the facade from outside", () => {
    const { session, wall, room } = roomSession();
    const paint = (normal: typeof inside, shift = false) => {
      session.space.click(
        pointing({ at: { x: 4000, y: 75 * normal.y, z: 1000 }, source: wall.id, normal, shift }),
      );
    };
    const props = () => session.document.model().elements.get(room.id)?.props ?? {};
    session.activateTool("materials");
    const { material } = session.state().defaults;
    paint(inside);
    expect(props()["wallMaterials"]).toEqual({ [wall.id]: material });
    paint(inside, true);
    expect(props()).toMatchObject({ wallMaterial: material });
    expect(props()["wallMaterials"]).toBeUndefined();
    paint(outside);
    const { leftMaterial, rightMaterial } =
      session.document.model().elements.get(wall.id)?.props ?? {};
    expect([leftMaterial, rightMaterial].filter((m) => m !== undefined)).toEqual([material]);
    session.undo();
    session.undo();
    session.undo();
    expect(props()["wallMaterials"]).toBeUndefined();
  });

  it("previews only the face under the cursor and picks its material up with Alt", () => {
    const { session, wall, room } = roomSession();
    const floor = pointing({ at: { x: 3000, y: 2000, z: 0 }, source: room.id });
    session.activateTool("materials");
    session.space.move(floor, false);
    expect(session.state().space.cursor).toBe("bucket");
    const ghost = session.space.ghostSolids({});
    expect(ghost).toHaveLength(1);
    session.space.click(floor);
    expect(session.state().space.ghost).toBeUndefined();
    session.setDefaults({ material: "paint-graphite" });
    session.space.click({ ...floor, alt: true });
    const { material } = session.state().defaults;
    expect(session.document.model().elements.get(room.id)?.props["floorMaterial"]).toBe(material);
    session.activateTool(undefined);
    expect(session.state().space.ghost).toBeUndefined();
    expect(
      paintTarget(
        session.document.model(),
        {
          source: wall.id,
          level: undefined,
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 0, z: 1 },
        },
        false,
      ),
    ).toBeUndefined();
  });

  it("painted on the third floor, a wall shows its colour on every repetition", () => {
    const { session, third, floors } = tipo();
    const model = session.document.model();
    const free = elementsOf(session, "column").find((c) => copiesOf(model, c.levelId) > 1);
    const piece =
      free ?? elementsOf(session, "furniture").find((c) => copiesOf(model, c.levelId) > 1);
    if (piece === undefined) throw new Error("setup");
    session.activateTool("materials");
    const on = pointing({ at: { x: 0, y: 0, z: 0 }, source: piece.id, level: third });
    session.space.enter(on);
    session.space.click(on);
    const { material } = session.state().defaults;
    expect(session.document.model().elements.get(piece.id)?.props["finish"]).toBe(material);
    const painted = deriveSolids(session.document.model(), SOLIDS).filter(
      (s) => s.source === piece.id && s.color !== undefined,
    );
    expect(new Set(painted.map((s) => s.level))).toEqual(new Set(floors));
    expect(facesOf(session, painted[0]?.color?.join() ?? "").length).toBeGreaterThanOrEqual(
      floors.length,
    );
  });
});
