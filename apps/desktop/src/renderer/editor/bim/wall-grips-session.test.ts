import { STANDARD_TYPES, vec2, WALL, type ModelSnapshot, type Vec2 } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { WALL_GRIP_HINTS } from "../tools/wall-grips.ts";
import { elementFields, fieldCommand, NEW_TYPE } from "./element-fields.ts";

const snapshot: ModelSnapshot = {
  version: 5,
  project: { id: "00000000-0000-4000-8000-000000000001", name: "Casa" },
  levels: [],
  layers: [],
  blocks: [],
  assets: [],
  types: STANDARD_TYPES.map((t) => ({ ...t })),
  elements: [],
  views: [],
  sheets: [],
};

const open = () => {
  const opened = openEditor(snapshot, {
    groundLevelName: "Térreo",
    onCommandError: vi.fn(),
    translate: (key) => key,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};
type Session = ReturnType<typeof open>;

const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};

/** A 6 × 4 m box of walls, back in Selecionar, with the bottom wall selected. */
const boxWithWall = (): { session: Session; id: string } => {
  const session = open();
  session.activateTool("wall");
  for (const [x, y] of [
    [0, 0],
    [6000, 0],
    [6000, 4000],
    [0, 4000],
    [0, 0],
  ] as const)
    click(session, x, y);
  session.escape();
  session.activateTool("select");
  const bottom = [...session.document.model().elements.values()].find(
    (e) =>
      e.kind === WALL && (e.props["start"] as Vec2).y === 0 && (e.props["end"] as Vec2).y === 0,
  );
  if (bottom === undefined) throw new Error("no wall");
  session.select([bottom.id]);
  return { session, id: bottom.id };
};

describe("the selected wall in Selecionar (M5B.2)", () => {
  it("shows its grips, length and clear distances", () => {
    const { session } = boxWithWall();
    session.pointerMove(vec2(3000, -900), 1);
    expect(session.state().hintKey).toBe(WALL_GRIP_HINTS.selected);
    const preview = session.state().scene.preview;
    expect(preview.filter((p) => p.kind === "arc")).toHaveLength(2);
    const texts = preview.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    // The length, and the clear span to the top wall: 4000 − 2 × 75 mm.
    expect(texts.length).toBeGreaterThanOrEqual(2);
    expect(texts.some((t) => t.includes("3,85") || t.includes("3.85"))).toBe(true);
  });

  it("stretches the wall by its end grip, click then click", () => {
    const { session, id } = boxWithWall();
    click(session, 6000, 0);
    expect(session.state().hintKey).toBe(WALL_GRIP_HINTS.stretch);
    click(session, 7500, 0);
    const end = session.document.model().elements.get(id as never)?.props["end"] as Vec2;
    expect(end.x).toBeCloseTo(7500, 0);
    expect(session.state().hintKey).toBe(WALL_GRIP_HINTS.selected);
    session.document.undo();
    const back = session.document.model().elements.get(id as never)?.props["end"] as Vec2;
    expect(back.x).toBeCloseTo(6000, 0);
  });
});

describe("dragging in Selecionar (M5B.2, M5B.9)", () => {
  it("drags a grip: press on the end, release where it goes", () => {
    const { session, id } = boxWithWall();
    session.pointerMove(vec2(6000, 0), 1);
    session.pointerDown(vec2(6000, 0), 1);
    session.pointerMove(vec2(7000, 0), 1);
    session.pointerUp(vec2(7000, 0), 1);
    const end = session.document.model().elements.get(id as never)?.props["end"] as Vec2;
    expect(end.x).toBeCloseTo(7000, 0);
  });

  it("keeps click then click when the release is where the press was", () => {
    const { session } = boxWithWall();
    session.pointerDown(vec2(6000, 0), 1);
    session.pointerUp(vec2(6000, 0), 1);
    expect(session.state().hintKey).toBe(WALL_GRIP_HINTS.stretch);
  });
});

describe("a new wall type from the type card (M5B.17)", () => {
  it("copies the type under a new name and gives it to the wall, undone as one step", () => {
    const { session, id } = boxWithWall();
    const model = (): ReturnType<Session["document"]["model"]> => session.document.model();
    const typeOf = (): unknown => model().elements.get(id as never)?.props["typeId"];
    const wall = model().elements.get(id as never);
    if (wall === undefined) throw new Error("no wall");
    const field = elementFields(model(), wall).find((f) => f.key === "typeId");
    if (field === undefined) throw new Error("no type field");
    expect(field.creates).toBe(true);
    expect(field.options?.[0]?.detailKey).toBe("properties.wallTypeDetail");
    const before = model().types.size;
    const command = fieldCommand(wall, field, `${NEW_TYPE}Parede da sala`);
    if (command === undefined) throw new Error("no command");
    session.document.execute(command);
    const typeId = typeOf() as string;
    expect(model().types.size).toBe(before + 1);
    expect(model().types.get(typeId as never)?.name).toBe("Parede da sala");
    session.document.undo();
    expect(model().types.size).toBe(before);
    expect(typeOf()).toBe(wall.props["typeId"]);
  });
});

describe("the wall's composition (M5B.17)", () => {
  it("lists its layers and edits a layer of the type", () => {
    const { session, id } = boxWithWall();
    const wall = session.document.model().elements.get(id as never);
    if (wall === undefined) throw new Error("no wall");
    const layers = elementFields(session.document.model(), wall).filter(
      (f) => f.section === "composition",
    );
    expect(layers.length).toBeGreaterThan(0);
    const [first] = layers;
    if (first === undefined) throw new Error("no layer");
    const command = fieldCommand(wall, first, "35");
    if (command === undefined) throw new Error("no command");
    session.document.execute(command);
    const type = session.document.model().types.get(wall.props["typeId"] as never);
    const props = type?.props as { layers: { thickness: number }[] };
    expect(props.layers[0]?.thickness).toBe(35);
    expect(fieldCommand(wall, first, "0")).toBeUndefined();
  });
});
