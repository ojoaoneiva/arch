import { STANDARD_TYPES, vec2, WALL, type ModelSnapshot, type Vec2 } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { WALL_GRIP_HINTS } from "../tools/wall-grips.ts";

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
