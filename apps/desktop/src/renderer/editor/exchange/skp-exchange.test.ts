import {
  createModel,
  OBJECT3D,
  STANDARD_TYPES,
  type CommandError,
  type ModelSnapshot,
  type Object3dProps,
} from "@grafita/core";
import { BIM_SOLIDS, createSolidRegistry, deriveSolids, object3dPlan } from "@grafita/views";
import { describe, expect, it, vi } from "vitest";
import { vec2 } from "@grafita/core";
import { elementFields } from "../bim/element-fields.ts";
import { openEditor } from "../open-editor.ts";
import { skpExport } from "./export-skp.ts";
import { placeSkp } from "./import-skp.ts";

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
    onCommandError: vi.fn<(e: CommandError) => void>(),
  });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

const reply = {
  groups: [
    {
      color: [120, 80, 40],
      positions: [-500, -300, 0, 500, -300, 0, 0, 300, 900],
      indices: [0, 1, 2],
    },
  ],
  outline: [
    { x: -500, y: -300 },
    { x: 500, y: -300 },
    { x: 0, y: 300 },
  ],
  height: 900,
  origin: { x: 2000, y: 1000, z: 0 },
};

describe("SketchUp in the editor (M4.11)", () => {
  it("places an import where it was drawn, in plan and in 3D", () => {
    const session = open();
    const command = placeSkp(session.levelId, reply, "Objeto");
    expect(command !== undefined && session.execute(command)).toBe(true);
    const model = session.document.model();
    const [object] = [...model.elements.values()].filter((e) => e.kind === OBJECT3D);
    if (object === undefined) throw new Error("no object");
    expect((object.props as unknown as Object3dProps).position).toEqual(vec2(2000, 1000));
    const plan = object3dPlan.draw(object, { model, drawPart: () => [] });
    expect(plan.some((p) => p.kind === "fill")).toBe(true);
    expect(object3dPlan.draw(object, { model, drawPart: () => [] })).toBe(plan);
    const [solid] = deriveSolids(model, createSolidRegistry(BIM_SOLIDS));
    expect(solid?.mesh.positions.slice(0, 3)).toEqual([1500, 700, 0]);
    const mirrored = { ...object, props: { ...object.props, mirrored: true, elevation: 1500 } };
    const [flipped] = createSolidRegistry(BIM_SOLIDS).solids(mirrored, model);
    expect(flipped?.mesh.indices).toEqual([2, 1, 0]);
    expect(
      object3dPlan
        .draw(mirrored, { model, drawPart: () => [] })
        .some((p) => p.kind === "line" && p.style === "hatch"),
    ).toBe(true);
    const lost = {
      ...object,
      props: { ...object.props, assetId: "00000000-0000-4000-8000-00000000ffff" },
    };
    expect(createSolidRegistry(BIM_SOLIDS).solids(lost, model)).toEqual([]);
  });

  it("shows each group in its colour, in the material given to it, or not at all (M11.15)", () => {
    const session = open();
    const command = placeSkp(session.levelId, reply, "Cadeira");
    if (command === undefined) throw new Error("not placed");
    session.execute(command);
    const model = session.document.model();
    const object = [...model.elements.values()].find((e) => e.kind === "object3d");
    if (object === undefined) throw new Error("no object");
    const solidOf = (e: typeof object) => createSolidRegistry(BIM_SOLIDS).solids(e, model)[0];
    const color = (reply.groups[0]?.color ?? []).map((c) => c / 255);
    expect(solidOf(object)?.color).toEqual(color);
    const field = elementFields(model, object).find((x) => x.key === "materials.0");
    const give = (value: string) => ({ ...object, props: field?.update?.(value) ?? {} });
    expect(solidOf(give("fabric-linen-grey"))?.finish?.texture).toBe("fabric-linen-grey");
    expect(solidOf(give("hidden"))).toBeUndefined();
    expect(give("").props["materials"]).toEqual({});
  });

  it("refuses an invalid reply", () => {
    const session = open();
    expect(placeSkp(session.levelId, { ...reply, outline: [] }, "x")).toBeUndefined();
    expect(placeSkp(session.levelId, "C:/x.skp", "x")).toBeUndefined();
  });

  it("exports the 3D grouped by category, and nothing for an empty model", () => {
    const session = open();
    session.activateTool("wall");
    for (const [x, y] of [
      [0, 0],
      [4000, 0],
    ]) {
      session.pointerMove(vec2(x ?? 0, y ?? 0), 1);
      session.pointerDown(vec2(x ?? 0, y ?? 0), 1);
    }
    session.finish();
    const command = placeSkp(session.levelId, reply, "Objeto");
    if (command !== undefined) session.execute(command);
    const exported = skpExport(session.document.model(), (m) => `group.${m}`);
    expect(exported?.groups.map((g) => g.name).sort()).toEqual(["group.furniture", "group.wall"]);
    expect(
      skpExport(createModel({ id: snapshot.project.id as never, name: "x" }), String),
    ).toBeUndefined();
  });
});
