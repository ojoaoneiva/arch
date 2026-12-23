import { describe, expect, it } from "vitest";
import { addElement } from "./element-commands.ts";
import { addLevel } from "./level-commands.ts";
import { putType, removeType } from "./type-commands.ts";
import { setElementsPhase, updateProject } from "./phase-project-commands.ts";
import type { Command, CommandContext } from "./command.ts";
import type { ElementId, LevelId, TypeId } from "../ids.ts";
import { createModel, type ElementType, type Model } from "../model/model.ts";
import { STANDARD_TYPES, WALL_TYPE_DRYWALL_10 } from "../model/standard-types.ts";
import { fromSnapshot, toSnapshot } from "../model/snapshot.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "../bim/bim-elements.ts";
import { level, toPlain, uid } from "../testing/support.ts";

const created = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
if (!created.ok) throw new Error("registry");
const context: CommandContext = { registry: created.value };
const L = uid(1) as LevelId;
const W = uid(10) as ElementId;

const run = (model: Model, command: Command): Model => {
  const applied = command.apply(model, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value.model;
};

const undoes = (model: Model, command: Command): void => {
  const applied = command.apply(model, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  const back = applied.value.inverse.apply(applied.value.model, context);
  expect(back.ok && toPlain(back.value.model)).toEqual(toPlain(model));
};

const withWall = (): Model =>
  run(
    run(createModel({ id: uid(99) as never, name: "Casa" }, STANDARD_TYPES), addLevel(level(L))),
    addElement({
      id: W,
      kind: "wall",
      levelId: L,
      props: {
        start: vec2(0, 0),
        end: vec2(3000, 0),
        typeId: WALL_TYPE_DRYWALL_10,
        height: 2800,
        baseOffset: 0,
        alignment: "center",
      },
    }),
  );

const custom: ElementType = {
  id: uid(300) as TypeId,
  kind: "wall",
  name: "Parede 20",
  props: { layers: [{ material: "concrete", thickness: 200 }] },
};

describe("type commands", () => {
  it("adds, edits and removes a type, each undoable", () => {
    const model = withWall();
    undoes(model, putType(custom));
    const added = run(model, putType(custom));
    undoes(added, putType({ ...custom, name: "Concreto 20" }));
    undoes(added, removeType(custom.id));
  });

  it("refuses invalid layers, a type in use and a missing type", () => {
    const model = withWall();
    const bad = putType({ ...custom, props: { layers: [] } }).apply(model, context);
    expect(!bad.ok && bad.error.code).toBe("invalid-props");
    const noKind = putType({ ...custom, kind: "room" }).apply(model, context);
    expect(!noKind.ok && noKind.error.code).toBe("unknown-kind");
    const inUse = removeType(WALL_TYPE_DRYWALL_10).apply(model, context);
    expect(!inUse.ok && inUse.error.code).toBe("type-in-use");
    const missing = removeType(uid(301) as TypeId).apply(model, context);
    expect(!missing.ok && missing.error.code).toBe("type-not-found");
    const input = putType({ ...custom, name: "" }).apply(model, context);
    expect(!input.ok && input.error.code).toBe("invalid-input");
  });
});

describe("phases and project settings", () => {
  it("sets a phase, stores new as none and undoes it", () => {
    const model = withWall();
    undoes(model, setElementsPhase([W], "demolished"));
    const demolished = run(model, setElementsPhase([W], "demolished"));
    expect(demolished.elements.get(W)?.phase).toBe("demolished");
    const back = run(demolished, setElementsPhase([W], "new"));
    expect("phase" in (back.elements.get(W) ?? {})).toBe(false);
    const missing = setElementsPhase([uid(55) as ElementId], "existing").apply(model, context);
    expect(!missing.ok && missing.error.code).toBe("element-not-found");
  });

  it("updates latitude and north, refusing values out of range", () => {
    const model = withWall();
    undoes(model, updateProject({ latitude: -23.55, north: 0.3 }));
    const bad = updateProject({ latitude: 120 }).apply(model, context);
    expect(!bad.ok && bad.error.code).toBe("invalid-input");
  });
});

describe("snapshot v4", () => {
  it("round-trips types and phases and seeds standard types into v3 snapshots", () => {
    const model = run(run(withWall(), putType(custom)), setElementsPhase([W], "existing"));
    const back = fromSnapshot(JSON.parse(JSON.stringify(toSnapshot(model))));
    expect(back.ok && toPlain(back.value)).toEqual(toPlain(model));
    const v3: Record<string, unknown> = { ...toSnapshot(createModel(model.project)), version: 3 };
    delete v3["types"];
    const migrated = fromSnapshot(v3);
    expect(migrated.ok && migrated.value.types.size).toBe(STANDARD_TYPES.length);
  });
});
