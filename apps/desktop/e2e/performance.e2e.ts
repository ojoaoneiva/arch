// M0-B8 performance: a 50k-segment plan stays at 60 fps while zooming (doc 05, budgets).
import { join } from "node:path";
import { DETAIL_LINE, fromSnapshot, newElementId, type ModelSnapshot } from "@grafita/core";
import { createProject } from "@grafita/store";
import { expect, test } from "@playwright/test";
import { canScreenshot, launchApp, stubDialogs, type RunningApp } from "./app.ts";

const SEGMENTS = 50_000;
const LEVEL = "00000000-0000-4000-8000-0000000000aa";
/** One frame at 60 Hz plus a 20% margin; checked only with a real GPU (not on CI runners). */
const FRAME_BUDGET_MS = 20;

/** A grid of short lines over the area the plan opens on (about 14 × 9 m). */
const writeProject = (file: string, workDir: string): void => {
  const snapshot: ModelSnapshot = {
    version: 5,
    project: { id: "00000000-0000-4000-8000-0000000000bb", name: "Desempenho" },
    levels: [{ id: LEVEL, name: "Térreo", elevation: 0 }],
    layers: [],
    blocks: [],
    assets: [],
    types: [],
    views: [],
    sheets: [],
    elements: Array.from({ length: SEGMENTS }, (_, i) => {
      const x = -4000 + (i % 250) * 56;
      const y = -2500 + Math.floor(i / 250) * 45;
      return {
        id: newElementId(),
        kind: DETAIL_LINE,
        levelId: LEVEL,
        props: { start: { x, y }, end: { x: x + 40, y: y + 30 } },
      };
    }),
  };
  const model = fromSnapshot(snapshot);
  if (!model.ok) throw new Error(model.error.code);
  const project = createProject(workDir, model.value);
  if (!project.ok) throw new Error(project.error.code);
  project.value.save(file);
  project.value.close();
};

let running: RunningApp;
test.beforeAll(async () => {
  running = await launchApp();
  const file = join(running.dir, "desempenho.grafita");
  writeProject(file, join(running.dir, "seed"));
  await stubDialogs(running.app, file);
});
test.afterAll(async () => {
  await running.quit();
});

test("zooms a 50k-segment plan at 60 fps", async () => {
  const page = running.page;
  await page.getByRole("button", { name: "Arquivo" }).click();
  await page.getByRole("menuitem", { name: "Abrir…" }).click();
  const plan = page.getByRole("img", { name: "Planta do pavimento" });
  await expect(plan).toHaveAttribute("data-elements", String(SEGMENTS), { timeout: 30_000 });

  // Zoom in and out once per frame inside the page, timing the gap between frames.
  const frames = await plan.evaluate(async (canvas) => {
    const box = canvas.getBoundingClientRect();
    const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
    const gaps: number[] = [];
    let last = performance.now();
    for (let i = 0; i < 120; i += 1) {
      const deltaY = i % 40 < 20 ? -20 : 20;
      canvas.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY, ...at }));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const now = performance.now();
      gaps.push(now - last);
      last = now;
    }
    return gaps;
  });
  const sorted = [...frames].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? Number.POSITIVE_INFINITY;
  test.info().annotations.push({ type: "median frame (ms)", description: median.toFixed(1) });
  console.info(`50k segments: median frame ${median.toFixed(1)} ms`);
  if (process.env["CI"] === undefined) expect(median).toBeLessThan(FRAME_BUDGET_MS);

  // The timed frames only count if the dispatched wheel events really zoom the drawing.
  const zoom = await plan.getAttribute("data-mm-per-pixel");
  const before = canScreenshot ? await plan.screenshot() : undefined;
  await plan.evaluate((canvas) => {
    const box = canvas.getBoundingClientRect();
    const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
    canvas.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: -400, ...at }));
  });
  await expect(plan).not.toHaveAttribute("data-mm-per-pixel", zoom ?? "");
  if (before !== undefined) {
    await expect.poll(async () => (await plan.screenshot()).equals(before)).toBe(false);
  }
});
