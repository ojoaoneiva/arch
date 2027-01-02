import { readdirSync, statSync } from "node:fs";
import { DAYLIGHT_SKIES } from "./daylight.ts";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import ptBR from "../../i18n/src/locales/pt-BR/content.json" with { type: "json" };
import en from "../../i18n/src/locales/en/content.json" with { type: "json" };
import es from "../../i18n/src/locales/es/content.json" with { type: "json" };
import data from "./catalog.json" with { type: "json" };
import {
  indexCatalog,
  libraryEntries,
  libraryEntry,
  materialEntry,
  modelEntry,
} from "./catalog.ts";
import { MATERIAL_CATEGORIES, MODEL_CATEGORIES, SECTION_OF } from "./catalog-schema.ts";

const PUBLIC = join(import.meta.dirname, "..", "public");

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory()
      ? files(path)
      : [relative(PUBLIC, path).replaceAll("\\", "/")];
  });

const named = (entry: {
  kind: string;
  file?: string;
  thumb?: string;
  maps?: object;
  variants?: { thumb?: string }[];
}): string[] => [
  ...(entry.file === undefined ? [] : [entry.file]),
  ...(entry.thumb === undefined ? [] : [entry.thumb]),
  ...(entry.variants ?? []).flatMap((v) => v.thumb ?? []),
  ...Object.values((entry.maps ?? {}) as Record<string, { file: string }>).map((m) => m.file),
];

describe("the bundled content library (M8, ADR-062)", () => {
  const entries = libraryEntries();
  const materials = entries.filter((e) => e.kind === "material");
  const models = entries.filter((e) => e.kind === "model");

  it("holds at least 100 materials across every category, and only the author's plants", () => {
    expect(materials.length).toBeGreaterThanOrEqual(100);
    expect(new Set(materials.map((m) => m.category))).toEqual(new Set(MATERIAL_CATEGORIES));
    // Plants made from the author's scans (ADR-067) and the ones made in Blender (ADR-087).
    expect(models.every((m) => SECTION_OF[m.category] === "vegetation")).toBe(true);
    expect(models.every((m) => m.source.license === "own")).toBe(true);
    expect(models.map((m) => m.id).sort()).toEqual(
      [
        "areca",
        "banana",
        "banana-tree",
        "beccariophoenix",
        "boxwood",
        "coconut-palm",
        "coconut-tall",
        "cordyline",
        "ficus",
        "guzmania",
        "licuala",
        "oak",
        "olive",
        "pandanus",
        "stachys",
        "tipuana",
        "tropical-tree",
      ].sort(),
    );
    expect(new Set(models.map((m) => m.category))).toEqual(
      new Set(MODEL_CATEGORIES.filter((c) => ["palm", "tree", "shrub", "plant"].includes(c))),
    );
  });

  it("keeps the ground covers light: three maps, a seamless square each (M9)", () => {
    const covers = materials.filter((m) => m.category === "ground-cover");
    expect(covers.map((m) => m.id).sort()).toEqual(["lawn-bermuda", "lawn-meadow", "moss"]);
    for (const c of covers) {
      expect(c.bytes).toBeLessThan(600 * 1024);
      expect(c.maps.normal?.pixels).toBe(512);
    }
    expect(
      covers
        .filter((m) => m.tags.includes("tufts"))
        .map((m) => m.id)
        .sort(),
    ).toEqual(["lawn-bermuda", "lawn-meadow"]);
  });

  it("pictures each variant of a generated plant, for the Figuras picker", () => {
    const palm = models.find((m) => m.id === "coconut-palm");
    expect(palm?.variants.map((v) => v.thumb)).toEqual(
      [0, 1, 2].map((i) => `content/thumbs/coconut-palm-${String(i)}.webp`),
    );
  });

  it("keeps the Blender plants light enough to stand by the hundred (ADR-087)", () => {
    const authored = models.filter((m) => m.authored === true);
    expect(authored.map((m) => m.id)).toEqual(["coconut-tall", "tropical-tree", "banana-tree"]);
    for (const { id, variants, bytes } of authored) {
      const [near = 0, middle = 0, far = 0] = variants[0]?.triangles ?? [];
      expect(near, id).toBeLessThanOrEqual(14_000);
      expect(middle, id).toBeLessThanOrEqual(3500);
      expect(far, id).toBeLessThanOrEqual(500);
      expect(bytes, id).toBeLessThan(3 * 2 ** 20);
    }
  });

  it("names a file only when it is there, and leaves no file unnamed", () => {
    const skies = DAYLIGHT_SKIES.map((s) => s.file);
    const listed = new Set([...entries.flatMap((e) => named(e as never)), ...skies]);
    const onDisk = new Set(files(join(PUBLIC, "content")));
    expect([...listed].filter((f) => !onDisk.has(f))).toEqual([]);
    expect([...onDisk].filter((f) => !listed.has(f))).toEqual([]);
  });

  it("gives every textured material colour, normal and ORM maps, and records their size", () => {
    for (const m of materials) {
      if (m.physical !== undefined) continue;
      expect(m.maps.color && m.maps.normal && m.maps.orm, m.id).toBeTruthy();
      const bytes = Object.values(m.maps).reduce((n, map) => n + (map?.bytes ?? 0), 0);
      // Its own maps and thumbnail; paint colours share another's maps under a tint.
      if (m.tint === undefined) expect(m.bytes, m.id).toBeGreaterThanOrEqual(bytes);
    }
  });

  it("credits a free source and licence for every entry", () => {
    for (const e of entries) {
      expect(["CC0-1.0", "own"]).toContain(e.source.license);
      if (e.source.name === "polyhaven" || e.source.name === "ambientcg")
        expect(e.source.license, e.id).toBe("CC0-1.0");
    }
  });

  it("names every entry in the three interface languages", () => {
    for (const names of [ptBR, en, es] as Record<string, string>[])
      for (const e of entries) expect(names[e.id], e.id).toBeTruthy();
  });

  it("finds entries by id and kind", () => {
    expect(materialEntry("marble-carrara")?.category).toBe("marble");
    expect(modelEntry("coconut-palm")?.category).toBe("palm");
    expect(libraryEntry(undefined)).toBeUndefined();
    expect(materialEntry("coconut-palm")).toBeUndefined();
    expect(modelEntry("marble-carrara")).toBeUndefined();
  });

  it("refuses a catalog that breaks the schema (a path that climbs out, an unknown licence)", () => {
    expect(indexCatalog(data).catalog.entries.length).toBe(entries.length);
    const [first] = (data as { entries: Record<string, unknown>[] }).entries;
    const bad = (patch: Record<string, unknown>) => ({
      version: 1,
      entries: [{ ...first, ...patch }],
    });
    expect(() => indexCatalog(bad({ thumb: "content/../../secret.webp" }))).toThrow();
    expect(() =>
      indexCatalog(bad({ source: { ...(first?.["source"] as object), license: "GPL-3.0" } })),
    ).toThrow();
  });
});
