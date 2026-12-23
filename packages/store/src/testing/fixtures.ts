/** Test helpers for the store (excluded from coverage). */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addElement,
  addLevel,
  createDefinitionRegistry,
  createModel,
  mm,
  newProjectId,
  transaction,
  type ElementId,
  type LevelId,
  type Model,
} from "@grafita/core";
import { z } from "zod";

export const tempDir = (): string => mkdtempSync(join(tmpdir(), "grafita-store-"));

const registry = createDefinitionRegistry([
  { kind: "test.box", schema: z.object({ width: z.number(), depth: z.number() }) },
]);

export const uid = (n: number): string =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

/** A model with one level and `count` elements. */
export const sampleModel = (count: number, name = "Casa"): Model => {
  if (!registry.ok) throw new Error("registry");
  const levelId = uid(1) as LevelId;
  const commands = [addLevel({ id: levelId, name: "Térreo", elevation: mm(0) })];
  for (let i = 0; i < count; i += 1) {
    commands.push(
      addElement({
        id: uid(1000 + i) as ElementId,
        kind: "test.box",
        levelId,
        props: { width: 100 + i, depth: 50 },
      }),
    );
  }
  const r = transaction("seed", commands).apply(createModel({ id: newProjectId(), name }), {
    registry: registry.value,
  });
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value.model;
};

export const plain = (model: Model): unknown => ({
  project: model.project,
  levels: [...model.levels.values()],
  elements: [...model.elements.values()].sort((a, b) => a.id.localeCompare(b.id)),
  views: [...model.views.values()],
  sheets: [...model.sheets.values()],
});
