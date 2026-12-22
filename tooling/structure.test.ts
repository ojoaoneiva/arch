// Code organization gate (doc 09 section 3.1): feature folders, no generic dumping grounds.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const GENERIC_FOLDERS = new Set(["utils", "util", "helpers", "helper", "misc", "common", "shared"]);
const ROOTS = ["packages", "apps"];

const folders = (dir: string): string[] => {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      return [path, ...folders(path)];
    });
};

describe("code organization", () => {
  it("has no generic folders such as utils or helpers", () => {
    const generic = ROOTS.flatMap(folders).filter((path) =>
      GENERIC_FOLDERS.has(path.split(/[\\/]/).at(-1) ?? ""),
    );
    expect(generic).toEqual([]);
  });
});
