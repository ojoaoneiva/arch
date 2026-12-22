// License gate (CLAUDE.md rule 5).
// - Shipped (production) dependencies: only the permissive allowlist.
// - Dev tooling (not shipped): anything except copyleft (GPL family, SSPL).
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const ALLOWED = [
  "MIT",
  "MIT-0",
  "ISC",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "0BSD",
  "CC0-1.0",
  "CC-BY-4.0",
  "BlueOak-1.0.0",
  "Unlicense",
  "Python-2.0",
  "PSF-2.0",
  "Zlib",
  // Fonts only (Inter, via @fontsource): free to bundle and embed; not a software copyleft.
  "OFL-1.1",
];
export const FORBIDDEN_ANYWHERE = ["GPL", "AGPL", "LGPL", "SSPL", "EUPL"];

const checker = "node_modules/license-checker-rseidelsohn/bin/license-checker-rseidelsohn";
const execFileAsync = promisify(execFile);

/** Resolves to an error message, or undefined when the gate passes. */
const check = async (label, args) => {
  try {
    await execFileAsync(
      process.execPath,
      [checker, "--excludePrivatePackages", "--summary", ...args],
      {
        encoding: "utf8",
        shell: false,
        maxBuffer: 64 * 1024 * 1024,
      },
    );
    console.log(`License gate (${label}): ok`);
    return undefined;
  } catch (error) {
    const detail =
      error && typeof error === "object" && "stderr" in error ? String(error.stderr) : "";
    return `License gate (${label}) failed:\n${detail}`;
  }
};

// Each workspace package that ships runtime dependencies is checked on its own. The checks are
// independent and some are slow (large packages such as three), so they run in parallel.
const checks = [];
for (const root of ["packages", "apps"].filter((dir) => existsSync(dir))) {
  for (const name of readdirSync(root)) {
    const dir = join(root, name);
    const manifest = join(dir, "package.json");
    if (!existsSync(manifest)) continue;
    const deps = JSON.parse(readFileSync(manifest, "utf8")).dependencies ?? {};
    if (Object.keys(deps).length === 0) continue;
    checks.push(
      check(`production ${dir}`, [
        "--start",
        dir,
        "--production",
        "--onlyAllow",
        ALLOWED.join(";"),
      ]),
    );
  }
}
checks.push(check("all", ["--failOn", FORBIDDEN_ANYWHERE.join(";")]));

const failures = (await Promise.all(checks)).filter((message) => message !== undefined);
for (const message of failures) console.error(message);
if (failures.length > 0) process.exit(1);
