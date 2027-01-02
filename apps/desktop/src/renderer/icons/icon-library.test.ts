import { describe, expect, it } from "vitest";
import { DEFAULT_COMMANDS, TOOLBAR_LAYOUT } from "../commands/default-commands.ts";
import { iconUrl, isClay, libraryIcons } from "./icon-library.ts";

describe("icon library", () => {
  it("bundles every icon of the design board, one folder per section", () => {
    const icons = libraryIcons();
    expect(icons).toHaveLength(145); // 140 of the board, outlet and luminaire (M3.8), the elevator (M5C.9)
    // vegetation (M5C.17) and the pool (M11.12)
    const sections = new Set(icons.map((icon) => icon.split("/")[0]));
    expect([...sections].sort()).toEqual(
      ["building", "draw", "file", "guides", "modify", "status", "symbols", "view3d"].sort(),
    );
  });

  it("resolves the icon of every command and menu", () => {
    const menus = TOOLBAR_LAYOUT.flat().flatMap((entry) =>
      typeof entry === "string" ? [] : [entry],
    );
    for (const { icon } of [...DEFAULT_COMMANDS, ...menus])
      expect(iconUrl(icon), icon).toBeTruthy();
  });

  it("tells the clay 3D icons apart", () => {
    expect(isClay("building/wall")).toBe(true);
    expect(isClay("draw/line")).toBe(false);
    expect(iconUrl("draw/missing")).toBeUndefined();
  });
});
