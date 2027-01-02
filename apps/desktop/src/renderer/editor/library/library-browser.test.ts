import { libraryEntry } from "@grafita/content";
import { describe, expect, it, vi } from "vitest";
import {
  browse,
  detailsOf,
  INITIAL_FILTER,
  sectionCategories,
  storedFavourites,
  storeFavourites,
  toggled,
} from "./library-browser.ts";

// The bundled library holds only plants (ADR-067): objects come from the test fixture.
vi.mock("@grafita/content", async (importOriginal) => {
  const { withTestObjects } = await import("@grafita/content/testing");
  return withTestObjects(await importOriginal());
});

const memory = (value: string | null) => {
  let kept = value;
  return {
    getItem: () => kept,
    setItem: (_key: string, next: string) => {
      kept = next;
    },
  };
};
const names: Readonly<Record<string, string>> = { monstera: "Costela-de-adão" };
const nameOf = (id: string): string => names[id] ?? id;

describe("library panel state (M8)", () => {
  it("keeps the favourites on this machine and ignores anything else stored", () => {
    const storage = memory(null);
    expect(storedFavourites(storage).size).toBe(0);
    storeFavourites(storage, toggled(new Set(["mirror"]), "coconut-palm"));
    expect([...storedFavourites(storage)]).toEqual(["mirror", "coconut-palm"]);
    expect([...toggled(storedFavourites(storage), "mirror")]).toEqual(["coconut-palm"]);
    expect(storedFavourites(memory('["ok", 3, "../x", "Bad"]'))).toEqual(new Set(["ok"]));
    expect(storedFavourites(memory("{not json")).size).toBe(0);
    expect(storedFavourites(memory('{"a":1}')).size).toBe(0);
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(storedFavourites(broken).size).toBe(0);
    expect(() => {
      storeFavourites(broken, new Set(["a"]));
    }).not.toThrow();
  });

  it("lists a tab, a category, a search and the favourites", () => {
    const vegetation = browse(INITIAL_FILTER, new Set(), nameOf);
    expect(vegetation.map((e) => e.id)).toEqual([
      "coconut-palm",
      "beccariophoenix",
      "areca",
      "licuala",
      "ficus",
      "tipuana",
      "olive",
      "oak",
      "pandanus",
      "cordyline",
      "boxwood",
      "banana",
      "guzmania",
      "stachys",
      "coconut-tall",
      "tropical-tree",
      "banana-tree",
    ]);
    const palms = browse({ ...INITIAL_FILTER, category: "palm" }, new Set(), nameOf);
    expect(palms.map((e) => e.id)).toEqual([
      "coconut-palm",
      "beccariophoenix",
      "areca",
      "licuala",
      "coconut-tall",
    ]);
    const found = browse({ ...INITIAL_FILTER, text: "praia" }, new Set(), nameOf);
    expect(found.map((e) => e.id)).toEqual(["coconut-palm", "pandanus", "coconut-tall"]);
    const only = { ...INITIAL_FILTER, favouritesOnly: true };
    expect(browse(only, new Set(["coconut-palm", "sofa-modern"]), nameOf).map((e) => e.id)).toEqual(
      ["coconut-palm"],
    );
    expect(sectionCategories("materials")).toContain("marble");
  });

  it("tells where an entry came from, its licence and its size", () => {
    const palm = libraryEntry("coconut-palm");
    const sofa = libraryEntry("sofa-modern");
    const marble = libraryEntry("marble-carrara");
    if (!palm || !sofa || !marble) throw new Error("catalog");
    const keys = (lines: ReturnType<typeof detailsOf>) => lines.map((l) => l.labelKey);
    expect(detailsOf(palm, 1)[1]).toEqual({
      labelKey: "library.details.license",
      value: "library.license.own",
      translated: true,
    });
    expect(keys(detailsOf(sofa))).toEqual([
      "library.details.source",
      "library.details.license",
      "library.details.authors",
      "library.details.size",
      "library.details.triangles",
      "library.details.variants",
      "library.details.file",
    ]);
    expect(detailsOf(sofa).find((l) => l.labelKey === "library.details.size")?.value).toMatch(
      /^\d+\.\d\d × \d+\.\d\d × \d+\.\d\d m$/,
    );
    const maps = detailsOf(marble).find((l) => l.labelKey === "library.details.maps");
    expect(maps?.value).toContain("normal");
    const glass = libraryEntry("glass-clear");
    if (glass === undefined) throw new Error("glass");
    expect(detailsOf(glass).find((l) => l.labelKey === "library.details.maps")?.value).toBe("—");
  });
});
