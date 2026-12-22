// Acceptance (M0-B3): killing the process during Save never corrupts the project file.
import { spawn } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createProject, openProject } from "./project-store.ts";
import { sampleModel, tempDir } from "./testing/fixtures.ts";

const runAndKill = (dir: string, file: string, afterMs: number): Promise<void> =>
  new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [join(import.meta.dirname, "testing", "save-loop.ts"), dir, file],
      {
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
    child.stdout.once("data", () => {
      setTimeout(() => child.kill("SIGKILL"), afterMs);
    });
    child.once("exit", () => {
      resolve();
    });
  });

describe("crash during save", () => {
  it("leaves a valid project file after repeated kills", async () => {
    const dir = tempDir();
    const file = join(dir, "casa.grafita");
    const seed = createProject(join(dir, "seed"), sampleModel(10, "seed"));
    if (!seed.ok) throw new Error("seed");
    seed.value.save(file);
    seed.value.close();

    for (const delay of [30, 90, 160, 250, 400]) {
      await runAndKill(dir, file, delay);
      const opened = openProject(file, join(dir, "check"));
      expect(opened.ok).toBe(true);
      if (!opened.ok) return;
      const model = opened.value.load();
      expect(model.ok).toBe(true);
      if (model.ok) expect(model.value.project.name).toMatch(/^(seed|loop-\d+)$/);
      opened.value.close();
    }
  }, 120_000);
});
