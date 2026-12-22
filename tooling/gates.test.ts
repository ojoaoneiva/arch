// Proves the CI gates fail on bad input (M0-B1 acceptance).
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const bin = (name: string): string =>
  join("node_modules", ".bin", process.platform === "win32" ? `${name}.cmd` : name);
const run = (cmd: string, args: string[], input?: string) =>
  spawnSync(bin(cmd), args, { encoding: "utf8", input, shell: process.platform === "win32" });

describe("CI gates", () => {
  it("dependency rules reject core importing react, another layer or package internals", () => {
    const r = run("depcruise", [
      "tooling/fixtures/depcruise",
      "--config",
      ".dependency-cruiser.cjs",
    ]);
    expect(r.status).not.toBe(0);
    expect(r.stdout).toContain("core-no-unresolved-runtime");
    expect(r.stdout).toContain("core-not-to-");
    expect(r.stdout).toContain("no-reaching-into-other-packages");
    expect(r.stdout).toContain("renderer-no-node-or-electron");
    expect(r.stdout).toContain("processes-stay-apart");
  });

  it("commitlint rejects a non-conventional message and accepts a conventional one", () => {
    expect(run("commitlint", [], "updated stuff").status).not.toBe(0);
    expect(run("commitlint", [], "feat(core): add command history").status).toBe(0);
    expect(run("commitlint", [], "Initial plan").status).toBe(0);
  });

  it("secretlint detects a test secret", () => {
    const dir = mkdtempSync(join(tmpdir(), "grafita-secret-"));
    const file = join(dir, "leak.txt");
    // Fake credential built at runtime so the repository itself never contains it.
    const fake = ["https://admin", ":", "S3cr3tPassw0rd", "@db.internal.example.org/x"].join("");
    writeFileSync(file, `url = "${fake}"\n`);
    try {
      const r = run("secretlint", [file]);
      expect(r.status).not.toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
