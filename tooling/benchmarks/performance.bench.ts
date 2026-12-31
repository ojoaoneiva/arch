// Performance budgets (M0-B10, doc 05 section 6). Run alone with `pnpm bench`.
// Budgets are regression nets: about 3x the slowest run measured on the development laptop,
// which itself varies 4-5x between runs (power state). Measurements are printed every run.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addDetailLine,
  addElements,
  addLevel,
  DETAIL_LINE,
  createDefinitionRegistry,
  createDocument,
  createModel,
  detailLineDefinition,
  mm,
  newElementId,
  newProjectId,
  vec2,
  type Element,
  type LevelId,
  type ProjectDocument,
} from "@grafita/core";
import { drawingStyle, toLineBuffers } from "@grafita/render2d";
import { createProject, openProject } from "@grafita/store";
import { createPlanRegistry, derivePlan, detailLinePlan, pickElement } from "@grafita/views";
import { afterAll, describe, expect, it } from "vitest";
import { budget, medianMs } from "./measure.ts";

const LEVEL = "00000000-0000-4000-8000-0000000000aa" as LevelId;
const plans = createPlanRegistry([detailLinePlan]);
const report: string[] = [];
afterAll(() => {
  console.info(`\nperformance (median ms)\n${report.join("\n")}`);
});
const record = (name: string, ms: number, limit: number): void => {
  report.push(`  ${name.padEnd(42)} ${ms.toFixed(1).padStart(8)}  (budget ${String(limit)})`);
  expect(ms).toBeLessThan(limit);
};

const lineElements = (count: number): Element[] =>
  Array.from({ length: count }, (_, i) => ({
    id: newElementId(),
    kind: DETAIL_LINE,
    levelId: LEVEL,
    props: { start: vec2(i * 10, 0), end: vec2(i * 10, 3000 + (i % 7)) },
  }));

const documentWithLines = (count: number): ProjectDocument => {
  const registry = createDefinitionRegistry([detailLineDefinition]);
  if (!registry.ok) throw new Error("registry");
  const doc = createDocument(createModel({ id: newProjectId(), name: "Bench" }), {
    registry: registry.value,
  });
  doc.execute(addLevel({ id: LEVEL, name: "Térreo", elevation: mm(0) }));
  doc.execute(addElements(lineElements(count)));
  return doc;
};

describe("performance budgets", () => {
  const big = documentWithLines(50_000);
  const plan = derivePlan(big.model(), LEVEL, plans);

  it("rebuilds the GPU buffers of 50k segments after an edit", () => {
    const limit = budget(60);
    const ms = medianMs(() => {
      toLineBuffers({
        primitives: plan,
        selected: new Set(),
        preview: [],
        origin: vec2(0, 0),
        inks: { base: { style: drawingStyle("technical"), unit: 50 } },
      });
    });
    record("rebuild line buffers, 50k segments", ms, limit);
  });

  it("derives a 50k-element plan fast enough to redraw after an edit", () => {
    record(
      "derive plan, 50k elements",
      medianMs(() => derivePlan(big.model(), LEVEL, plans)),
      budget(150),
    );
  });

  it("picks under the cursor among 50k segments within a frame", () => {
    record(
      "pick, 50k segments",
      medianMs(() => pickElement(plan, vec2(250_000, 1500), 5)),
      budget(50),
    );
  });

  it("adds 50k elements in one batch (import, paste) within seconds", () => {
    const elements = lineElements(50_000);
    const ms = medianMs(() => {
      const doc = documentWithLines(0);
      doc.execute(addElements(elements));
    }, 3);
    record("bulk add, 50k elements", ms, budget(6000));
  });

  it("answers an edit and its undo in a 10k-element model", () => {
    const doc = documentWithLines(10_000);
    const ms = medianMs(() => {
      doc.execute(addDetailLine(LEVEL, vec2(0, 0), vec2(1, 1)));
      doc.undo();
    });
    record("edit + undo, 10k elements", ms, budget(250));
  });

  it("saves and opens a 10k-element project in a few seconds", () => {
    const dir = mkdtempSync(join(tmpdir(), "grafita-bench-"));
    try {
      const model = documentWithLines(10_000).model();
      const file = join(dir, "bench.grafita");
      const save = medianMs(() => {
        const project = createProject(join(dir, "work"), model);
        if (!project.ok) throw new Error("create");
        project.value.save(file);
        project.value.close();
      }, 3);
      record("save, 10k elements", save, budget(6000));
      const open = medianMs(() => {
        const project = openProject(file, join(dir, "work"));
        if (!project.ok) throw new Error("open");
        project.value.load();
        project.value.close();
      }, 3);
      record("open + load, 10k elements", open, budget(4000));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
