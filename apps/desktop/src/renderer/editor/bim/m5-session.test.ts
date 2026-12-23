// M5.2, M5.10, M5.11: the V1 tools in the editor, their panel and their Properties.
import {
  createModel,
  newElementId,
  newProjectId,
  STANDARD_TYPES,
  vec2,
  type Element,
  type LevelId,
  type ModelSnapshot,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { openEditor } from "../open-editor.ts";
import { INITIAL_DEFAULTS } from "../tools/bim/bim-defaults.ts";
import { MARKER_HINTS } from "../tools/marker-tools.ts";
import { elementFields, fieldCommand } from "./element-fields.ts";
import { toolChange, toolPanel } from "./tool-fields.ts";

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
    onCommandError: () => undefined,
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};
type Session = ReturnType<typeof open>;

const click = (session: Session, x: number, y: number): void => {
  session.pointerMove(vec2(x, y), 1);
  session.pointerDown(vec2(x, y), 1);
};
const ofKind = (session: Session, kind: string): Element[] =>
  [...session.document.model().elements.values()].filter((e) => e.kind === kind);

describe("V1 tools in the editor", () => {
  it("places pillars, columns and footings with one click", () => {
    const session = open();
    session.activateTool("pillar");
    expect(session.state().hintKey).toBe("hint.placePoint");
    session.pointerMove(vec2(100, 100), 1);
    expect(session.state().scene.preview.length).toBeGreaterThan(0);
    click(session, 1000, 1000);
    session.activateTool("column");
    click(session, 2000, 1000);
    session.activateTool("foundation");
    click(session, 1000, 1000);
    const columns = ofKind(session, "column");
    expect(columns.map((c) => c.props["shape"]).sort()).toEqual(["circle", "rectangle"]);
    expect(ofKind(session, "foundation")[0]?.props["position"]).toEqual(vec2(1000, 1000));
  });

  it("points a stair and runs a ramp between two clicks", () => {
    const session = open();
    session.activateTool("stair");
    click(session, 0, 0);
    click(session, 0, 1000);
    const stair = ofKind(session, "stair")[0];
    expect(stair?.props["rotation"]).toBeCloseTo(Math.PI / 2);
    session.activateTool("ramp");
    click(session, 0, 3000);
    click(session, 5000, 3000);
    expect(ofKind(session, "ramp")[0]?.props).toMatchObject({ end: vec2(5000, 3000) });
  });

  it("opens a vão in a wall", () => {
    const session = open();
    session.activateTool("wall");
    click(session, 0, 0);
    click(session, 5000, 0);
    session.escape();
    session.activateTool("opening");
    click(session, 2500, 0);
    click(session, 2500, 400);
    expect(ofKind(session, "opening")[0]?.props).toMatchObject({ width: 900, sill: 0 });
  });

  it("numbers grid axes, marks the level and writes a comment", () => {
    const session = open();
    session.activateTool("gridAxis");
    click(session, 0, 0);
    click(session, 0, 5000);
    click(session, 3000, 0);
    click(session, 3000, 5000);
    expect(ofKind(session, "grid-axis").map((a) => a.props["label"])).toEqual(["1", "2"]);
    session.activateTool("levelPlan");
    click(session, 100, 100);
    expect(ofKind(session, "level-mark")[0]?.props["level"]).toBe(0);
    session.activateTool("comments");
    expect(session.state().hintKey).toBe(MARKER_HINTS.comment);
    click(session, 500, 500);
    expect(session.state().textEntry).toBe(true);
    session.enterText("  Ver com cliente ");
    expect(ofKind(session, "comment")[0]?.props).toMatchObject({
      text: "Ver com cliente",
      hidden: false,
    });
  });
});

describe("V1 panels and properties", () => {
  const model = createModel({ id: newProjectId(), name: "Casa" }, STANDARD_TYPES);
  const levelId = "level" as LevelId;

  it("shows every field of a placed tool and stores its edits", () => {
    const panel = toolPanel("pillar", model, INITIAL_DEFAULTS, levelId);
    expect(panel?.fields.map((f) => f.key)).toContain("depth");
    const changed = toolChange("pillar", INITIAL_DEFAULTS, "width", "250");
    expect(changed?.placed?.["pillar"]).toMatchObject({ width: 250 });
    expect(toolChange("pillar", INITIAL_DEFAULTS, "width", "abc")).toBeUndefined();
    expect(toolChange("pillar", INITIAL_DEFAULTS, "material", "steel")?.placed?.["pillar"]).toEqual(
      expect.objectContaining({ material: "steel" }),
    );
  });

  it("hides the depth of round columns and toggles a comment", () => {
    const column: Element = {
      id: newElementId(),
      kind: "column",
      levelId,
      props: { shape: "circle", width: 300, depth: 300 },
    };
    expect(elementFields(model, column).map((f) => f.key)).not.toContain("depth");
    const comment: Element = {
      id: newElementId(),
      kind: "comment",
      levelId,
      props: { position: vec2(0, 0), text: "a", hidden: false },
    };
    const hidden = elementFields(model, comment).find((f) => f.key === "hidden");
    expect(hidden?.update?.("true")).toMatchObject({ hidden: true });
    expect(hidden === undefined ? undefined : fieldCommand(comment, hidden, "true")).toBeDefined();
  });
});
