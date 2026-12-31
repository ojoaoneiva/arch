import { chosenFigure } from "../../../app/figures-container.tsx";
import { LIBRARY_OBJECT, STANDARD_TYPES, vec2, type ModelSnapshot } from "@grafita/core";
import { modelEntry } from "@grafita/content";
import { describe, expect, it, vi } from "vitest";
import { elementFields, fieldCommand } from "../../bim/element-fields.ts";
import { elementTitle } from "../../bim/element-title.ts";
import { openEditor } from "../../open-editor.ts";
import { placeGlb } from "../../exchange/import-library.ts";
import { LIBRARY_HINTS, mountElevation } from "./library-tool.ts";

// The bundled library holds only plants (ADR-067): objects come from the test fixture.
vi.mock("@grafita/content", async (importOriginal) => {
  const { withTestObjects } = await import("@grafita/content/testing");
  return withTestObjects(await importOriginal());
});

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

const click = (s: Session, x: number, y: number): void => {
  s.pointerMove(vec2(x, y), 1);
  s.pointerDown(vec2(x, y), 1);
};
const objects = (s: Session) =>
  [...s.document.model().elements.values()].filter((e) => e.kind === LIBRARY_OBJECT);

describe("Biblioteca tool (M8)", () => {
  it("spreads several plants with one click, one undo step, each with its own seed", () => {
    const s = open();
    s.setDefaults({ library: { model: "coconut-palm", variant: 0, scale: 1, spread: 5 } });
    s.activateTool("library");
    s.pointerMove(vec2(0, 0), 1);
    const preview = s.state().scene.preview.length;
    click(s, 0, 0);
    const placed = objects(s);
    expect(placed).toHaveLength(5);
    expect(new Set(placed.map((e) => e.props["seed"])).size).toBe(5);
    // The palm comes in three variants: the copies take them in turn.
    expect(new Set(placed.map((e) => e.props["variant"]))).toEqual(new Set([0, 1, 2]));
    const width = modelEntry("coconut-palm")?.variants[0]?.size[0] ?? 0;
    for (const e of placed) {
      const p = e.props["position"] as { x: number; y: number };
      expect(Math.hypot(p.x, p.y)).toBeLessThan(width * 0.85 * Math.sqrt(5) * 1.2);
    }
    // The preview showed the five plants it placed.
    expect(preview).toBeGreaterThan(4 * 27);
    s.undo();
    expect(objects(s)).toHaveLength(0);
  });

  it("never spreads an object", () => {
    const s = open();
    s.setDefaults({ library: { model: "sofa-modern", variant: 0, scale: 1, spread: 9 } });
    s.activateTool("library");
    click(s, 0, 0);
    click(s, 0, -2000);
    expect(objects(s)).toHaveLength(1);
  });

  it("plants with one click, each plant with a seed of its own", () => {
    const s = open();
    s.setDefaults({ library: { model: "coconut-palm", variant: 2, scale: 1.2, spread: 1 } });
    s.activateTool("library");
    s.pointerMove(vec2(500, 500), 1);
    expect(s.state().scene.preview.length).toBeGreaterThan(20);
    click(s, 1000, 0);
    click(s, 9000, 0);
    const [a, b] = objects(s);
    expect(a?.props).toMatchObject({ model: "coconut-palm", variant: 2, scale: 1.2, elevation: 0 });
    expect(a?.props["seed"]).not.toBe(b?.props["seed"]);
    expect(s.state().hintKey).toBe(LIBRARY_HINTS.place);
  });

  it("turns an object towards the second click, and a quarter with Space", () => {
    const s = open();
    s.setDefaults({ library: { model: "sofa-modern", variant: 0, scale: 1, spread: 1 } });
    s.activateTool("library");
    click(s, 0, 0);
    expect(objects(s)).toHaveLength(0);
    expect(s.state().hintKey).toBe(LIBRARY_HINTS.turn);
    // Its front faces −y; pointing east turns it a quarter, rounded to 15° steps.
    click(s, 2000, 100);
    expect(objects(s)[0]?.props["rotation"]).toBeCloseTo(Math.PI / 2);
    s.pointerMove(vec2(5000, 5000), 1);
    s.flip();
    click(s, 5000, 5000);
    click(s, 5000, 5000);
    expect(objects(s)[1]?.props["rotation"]).toBeCloseTo(Math.PI / 2);
  });

  it("hangs and mounts objects at their usual heights", () => {
    const pendant = modelEntry("pendant-modern");
    const lamp = modelEntry("table-lamp-pipe");
    const sconce = modelEntry("wall-sconce");
    const sofa = modelEntry("sofa-modern");
    if (!pendant || !lamp || !sconce || !sofa) throw new Error("catalog");
    expect(mountElevation(pendant, 900)).toBe(1700);
    expect(mountElevation(lamp, 300)).toBe(750);
    expect(mountElevation(sconce, 400)).toBe(1500);
    expect(mountElevation(sofa, 800)).toBe(0);
  });

  it("asks for a model when the chosen one is not in the catalog", () => {
    const s = open();
    s.setDefaults({ library: { model: "no-such-model", variant: 0, scale: 1, spread: 1 } });
    s.activateTool("library");
    click(s, 0, 0);
    expect(s.state().hintKey).toBe(LIBRARY_HINTS.none);
    expect(objects(s)).toHaveLength(0);
  });
});

describe("library objects in Properties (M8)", () => {
  it("shows the model, its variants, scale, height and seed, and changes the model", () => {
    const s = open();
    s.setDefaults({ library: { model: "coconut-palm", variant: 1, scale: 1, spread: 1 } });
    s.activateTool("library");
    click(s, 0, 0);
    const placed = objects(s)[0];
    if (placed === undefined) throw new Error("placed");
    expect(elementTitle(placed, (k) => k)).toBe("content:coconut-palm");
    const fields = elementFields(s.document.model(), placed);
    expect(fields.map((f) => f.key)).toEqual(["model", "variant", "scale", "elevation", "seed"]);
    const model = fields.find((f) => f.key === "model");
    if (model === undefined) throw new Error("model field");
    const command = fieldCommand(placed, model, "sofa-modern");
    expect(command !== undefined && s.execute(command)).toBe(true);
    expect(objects(s)[0]?.props).toMatchObject({ model: "sofa-modern", variant: 0 });
  });

  it("names an imported model by its file and shows no catalog fields", () => {
    const s = open();
    const outline = [
      { x: -300, y: -300 },
      { x: 300, y: -300 },
      { x: 0, y: 300 },
    ];
    const reply = { data: new Uint8Array([103, 108, 84, 70]), outline, height: 900 };
    const command = placeGlb(s.levelId, reply, "Cadeira");
    expect(command !== undefined && s.execute(command)).toBe(true);
    const placed = objects(s)[0];
    if (placed === undefined) throw new Error("placed");
    expect(elementTitle(placed, (k) => k)).toBe("Cadeira");
    const keys = elementFields(s.document.model(), placed).map((f) => f.key);
    expect(keys).toEqual(["name", "scale", "elevation", "seed"]);
  });
});

describe("Figuras tool (M9)", () => {
  it("sets down the plant chosen in its picker, one per click, whatever the library holds", () => {
    const s = open();
    s.setDefaults({ library: { model: "sofa-modern", variant: 0, scale: 2, spread: 9 } });
    s.setDefaults({ figure: { model: "coconut-palm", variant: 2 } });
    s.activateTool("figures");
    click(s, 0, 0);
    click(s, 5000, 0);
    expect(objects(s).map((e) => [e.props["model"], e.props["variant"], e.props["scale"]])).toEqual(
      [
        ["coconut-palm", 2, 1],
        ["coconut-palm", 2, 1],
      ],
    );
  });
});

describe("people in the Figuras tool (M10.27)", () => {
  it("sets down the chosen person, turned by Space, and takes it back", () => {
    const s = open();
    s.setDefaults({ figure: chosenFigure("person:walking", s.state().defaults.figure) });
    s.activateTool("figures");
    click(s, 1000, 2000);
    const people = () =>
      [...s.document.model().elements.values()].filter((e) => e.kind === "entourage");
    expect(people().map((e) => e.props["figure"])).toEqual(["walking"]);
    const [placed] = people();
    if (placed === undefined) throw new Error("placed");
    const keys = elementFields(s.document.model(), placed).map((f) => f.key);
    expect(keys).toEqual(["figure", "rotation", "mirrored", "scale", "elevation", "onlyView"]);
    s.undo();
    expect(people()).toHaveLength(0);
    s.setDefaults({ figure: chosenFigure("oak#1", s.state().defaults.figure) });
    expect(s.state().defaults.figure).toEqual({ model: "oak", variant: 1 });
  });
});
