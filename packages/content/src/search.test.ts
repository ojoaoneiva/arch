import { describe, expect, it } from "vitest";
import pt from "../../i18n/src/locales/pt-BR/content.json" with { type: "json" };
import { libraryEntries } from "./catalog.ts";
import { categoriesIn, folded, searchLibrary, sectionOf } from "./search.ts";

const names = pt as Record<string, string>;
const nameOf = (id: string): string => names[id] ?? id;
const ids = (found: readonly { id: string }[]) => found.map((e) => e.id);

describe("searching the library (M8)", () => {
  const entries = libraryEntries();

  it("ignores case and accents, and needs every word", () => {
    expect(folded("  Ipê-Amarelo ")).toBe("ipe-amarelo");
    expect(ids(searchLibrary(entries, { text: "ipe" }, nameOf))).toEqual([
      "tree-ipe-yellow",
      "tree-ipe-purple",
    ]);
    expect(ids(searchLibrary(entries, { text: "COSTELA adao" }, nameOf))).toEqual(["monstera"]);
    expect(searchLibrary(entries, { text: "zzz" }, nameOf)).toEqual([]);
  });

  it("matches tags and categories too", () => {
    expect(ids(searchLibrary(entries, { text: "palmeira" }, nameOf))).toContain("coconut-palm");
    expect(searchLibrary(entries, { text: "marble" }, nameOf).length).toBeGreaterThanOrEqual(8);
  });

  it("filters by tab, category and favourites", () => {
    const vegetation = searchLibrary(entries, { section: "vegetation" }, nameOf);
    expect(vegetation.every((e) => sectionOf(e) === "vegetation")).toBe(true);
    const palms = searchLibrary(entries, { section: "vegetation", category: "palm" }, nameOf);
    expect(ids(palms)).toEqual(["coconut-palm", "royal-palm", "areca-palm"]);
    const favourites = new Set(["mirror", "bench-wood"]);
    expect(ids(searchLibrary(entries, { only: favourites }, nameOf))).toEqual([
      "mirror",
      "bench-wood",
    ]);
    expect(searchLibrary(entries, {}, nameOf)).toHaveLength(entries.length);
  });

  it("lists a tab's categories in catalog order", () => {
    expect(categoriesIn(entries, "vegetation")).toEqual([
      "tree",
      "palm",
      "plant",
      "shrub",
      "flower",
      "grass",
    ]);
    expect(categoriesIn(entries, "materials")[0]).toBe("wood");
  });
});
