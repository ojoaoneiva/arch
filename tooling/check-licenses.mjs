// License gate (CLAUDE.md rule 5).
// - Shipped (production) dependencies: only the permissive allowlist.
// - Dev tooling (not shipped): anything except copyleft (GPL family, SSPL).
import { execFileSync } from "node:child_process";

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
];
export const FORBIDDEN_ANYWHERE = ["GPL", "AGPL", "LGPL", "SSPL", "EUPL"];

const checker = "node_modules/license-checker-rseidelsohn/bin/license-checker-rseidelsohn";
const run = (label, args) => {
  try {
    execFileSync(process.execPath, [checker, "--excludePrivatePackages", "--summary", ...args], {
      encoding: "utf8",
      stdio: ["ignore", "ignore", "inherit"],
      shell: false,
    });
    console.log(`License gate (${label}): ok`);
  } catch {
    console.error(`License gate (${label}) failed: see the package named above.`);
    process.exit(1);
  }
};

run("production", ["--production", "--onlyAllow", ALLOWED.join(";")]);
run("all", ["--failOn", FORBIDDEN_ANYWHERE.join(";")]);
