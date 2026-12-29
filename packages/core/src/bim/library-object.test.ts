import { describe, expect, it } from "vitest";
import { putAsset } from "../commands/asset-commands.ts";
import { updateProject } from "../commands/phase-project-commands.ts";
import type { CommandContext } from "../commands/command.ts";
import type { AssetId } from "../ids.ts";
import { GLB_MIME, type ProjectMaterial } from "../model/model.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { emptyModel, uid } from "../testing/support.ts";
import { reflection, rotation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import {
  DEFAULT_LIBRARY_OBJECT,
  IMPORTED_MODEL,
  LIBRARY_OBJECT,
  LIBRARY_OUTLINE_MAX,
  importedAsset,
} from "./library-object.ts";
import { ROOM } from "./room.ts";

const registry = (() => {
  const created = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  return created.value;
})();
const context: CommandContext = { registry };
const palm = { ...DEFAULT_LIBRARY_OBJECT, model: "coconut-palm", position: vec2(2000, 0) };
const square = [vec2(-300, -300), vec2(300, -300), vec2(300, 300), vec2(-300, 300)];
const imported = {
  ...palm,
  model: `${IMPORTED_MODEL}${uid(7)}`,
  name: "Cadeira.glb",
  outline: square,
  height: 820,
};

describe("library object (M8)", () => {
  it("validates a catalog model and an imported one with its footprint and height", () => {
    expect(registry.validate(LIBRARY_OBJECT, palm).ok).toBe(true);
    expect(registry.validate(LIBRARY_OBJECT, { ...palm, variant: 2, scale: 1.3 }).ok).toBe(true);
    expect(registry.validate(LIBRARY_OBJECT, imported).ok).toBe(true);
  });

  it("refuses a bad id, a variant past the last, a null scale and a broken seed", () => {
    for (const model of ["Coconut", "-palm", "asset:xyz", "a".repeat(49), "../palm"])
      expect(registry.validate(LIBRARY_OBJECT, { ...palm, model }).ok).toBe(false);
    expect(registry.validate(LIBRARY_OBJECT, { ...palm, variant: 16 }).ok).toBe(false);
    expect(registry.validate(LIBRARY_OBJECT, { ...palm, scale: 0 }).ok).toBe(false);
    expect(registry.validate(LIBRARY_OBJECT, { ...palm, seed: 1.5 }).ok).toBe(false);
    const many = Array.from({ length: LIBRARY_OUTLINE_MAX + 1 }, (_, i) => vec2(i, i * i));
    expect(registry.validate(LIBRARY_OBJECT, { ...imported, outline: many }).ok).toBe(false);
    expect(registry.validate(LIBRARY_OBJECT, { ...imported, height: 0 }).ok).toBe(false);
  });

  it("names the asset of an imported model and nothing for a catalog one", () => {
    expect(importedAsset(imported.model)).toBe(uid(7));
    expect(importedAsset(palm.model)).toBeUndefined();
  });

  it("moves, turns and mirrors a placed model", () => {
    const turned = registry.transform(LIBRARY_OBJECT, palm, rotation(vec2(0, 0), Math.PI / 2));
    expect(turned.ok && (turned.value["position"] as { x: number }).x).toBeCloseTo(0);
    expect(turned.ok && (turned.value["position"] as { y: number }).y).toBeCloseTo(2000);
    expect(turned.ok && (turned.value["rotation"] as number)).toBeCloseTo(Math.PI / 2);
    const flipped = registry.transform(LIBRARY_OBJECT, palm, reflection(vec2(0, 0), vec2(0, 1)));
    expect(flipped.ok && flipped.value["mirrored"]).toBe(true);
    expect(flipped.ok && (flipped.value["position"] as { x: number }).x).toBeCloseTo(-2000);
  });
});

describe("room ceiling material and project materials (M8)", () => {
  const room = { seed: vec2(0, 0), name: "Sala", number: "1" };

  it("keeps a material for the ceiling as for the floor and the walls", () => {
    const finished = { ...room, floorMaterial: "wood-oak", ceilingMaterial: "plaster-white" };
    expect(registry.validate(ROOM, finished).ok).toBe(true);
    expect(registry.validate(ROOM, { ...room, ceilingMaterial: "x".repeat(49) }).ok).toBe(false);
  });

  it("stores imported materials on the project and undoes them", () => {
    const material: ProjectMaterial = {
      name: "Tijolo",
      color: uid(3) as AssetId,
      size: [1.2, 0.6],
      roughness: 0.8,
      metalness: 0,
      average: [0.6, 0.3, 0.2],
    };
    const model = emptyModel();
    const applied = updateProject({ materials: [material] }).apply(model, context);
    expect(applied.ok && applied.value.model.project.materials).toEqual([material]);
    const back = applied.ok && applied.value.inverse.apply(applied.value.model, context);
    expect(back && back.ok && back.value.model.project.materials).toBeUndefined();
    const huge = updateProject({ materials: [{ ...material, size: [80, 1] }] });
    expect(huge.apply(model, context).ok).toBe(false);
  });

  it("keeps an imported glTF binary as a project asset", () => {
    const glb = { id: uid(4) as AssetId, mime: GLB_MIME, data: "Z2xURgIAAAA=" } as const;
    const put = putAsset(glb).apply(emptyModel(), context);
    expect(put.ok && put.value.model.assets.get(glb.id)?.mime).toBe(GLB_MIME);
  });
});
