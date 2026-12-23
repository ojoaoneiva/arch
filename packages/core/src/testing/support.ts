/** Test-only helpers (excluded from coverage and from the public API). */
import { z } from "zod";
import { newProjectId, type ElementId, type LevelId } from "../ids.ts";
import { createModel, type Element, type Level, type Model } from "../model/model.ts";
import { createDefinitionRegistry, type DefinitionRegistry } from "../registry/registry.ts";
import { mm } from "../units.ts";
import type { CommandContext } from "../commands/command.ts";

/** A minimal element kind used only by tests (M0-B2: "registry with one test element"). */
export const testBoxDefinition = {
  kind: "test.box",
  schema: z.object({
    width: z.number().positive().max(100_000),
    depth: z.number().positive().max(100_000),
    label: z.string().max(50).default(""),
  }),
};

export const testRegistry = (): DefinitionRegistry => {
  const created = createDefinitionRegistry([testBoxDefinition]);
  if (!created.ok) throw new Error("test registry");
  return created.value;
};

export const testContext = (): CommandContext => ({ registry: testRegistry() });

export const emptyModel = (): Model => createModel({ id: newProjectId(), name: "Test" });

export const level = (id: string, elevation = 0, name = "Level"): Level => ({
  id: id as LevelId,
  name,
  elevation: mm(elevation),
});

export const box = (id: string, levelId: string, width = 1000, depth = 600): Element => ({
  id: id as ElementId,
  kind: "test.box",
  levelId: levelId as LevelId,
  props: { width, depth, label: "" },
});

/** Plain, order-independent representation for deep equality of models. */
export const toPlain = (model: Model): unknown => ({
  project: model.project,
  levels: [...model.levels.values()].sort((a, b) => a.id.localeCompare(b.id)),
  elements: [...model.elements.values()].sort((a, b) => a.id.localeCompare(b.id)),
  layers: [...model.layers.values()].sort((a, b) => a.id.localeCompare(b.id)),
  blocks: [...model.blocks.values()].sort((a, b) => a.id.localeCompare(b.id)),
  assets: [...model.assets.values()].sort((a, b) => a.id.localeCompare(b.id)),
  types: [...model.types.values()].sort((a, b) => a.id.localeCompare(b.id)),
  views: [...model.views.values()].sort((a, b) => a.id.localeCompare(b.id)),
  sheets: [...model.sheets.values()].sort((a, b) => a.id.localeCompare(b.id)),
});

/** Deterministic valid UUID for tests: uid(1) -> 00000000-0000-4000-8000-000000000001. */
export const uid = (n: number): string =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
