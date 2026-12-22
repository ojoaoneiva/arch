import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const eslint = join("node_modules", ".bin", process.platform === "win32" ? "eslint.cmd" : "eslint");

describe("i18n lint gate", () => {
  it.each(["packages/ui/src/component.tsx", "apps/desktop/src/component.tsx"])(
    "rejects literal JSX text in %s",
    (filename) => {
      const input = readFileSync("tooling/fixtures/i18n/literal.tsx", "utf8");
      const result = spawnSync(eslint, ["--stdin", "--stdin-filename", filename], {
        encoding: "utf8",
        input,
        shell: process.platform === "win32",
      });
      expect(result.status).not.toBe(0);
      expect(result.stdout).toContain("i18next/no-literal-string");
    },
  );
});
