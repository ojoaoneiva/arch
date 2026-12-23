/**
 * i18n audit (M4.9, rule 6): every key the interface names in its source exists in both
 * locales, and so does the key of every catalog entry (presets, parts, materials, symbols) the
 * interface builds keys from at run time. Strings are found by their first segment: a quoted
 * "ns.rest" whose ns is a top-level locale section counts as a key.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  DOOR_KINDS,
  PLAN_TEMPLATES,
  VIEW_CATEGORIES,
  VIEW_KINDS,
  VIEW_STYLES,
} from "@grafita/core";
import {
  FURNITURE_FAMILIES,
  JOINERY_MATERIALS,
  JOINERY_PRESETS,
  PANEL_ROLES,
  TECHNICAL_SYMBOLS,
} from "@grafita/views";
import { describe, expect, it } from "vitest";
import en from "../../../../../packages/i18n/src/locales/en/common.json" with { type: "json" };
import ptBR from "../../../../../packages/i18n/src/locales/pt-BR/common.json" with { type: "json" };

const REPO = resolve(import.meta.dirname, "../../../../..");
const ROOTS = ["apps/desktop/src/renderer", "packages/views/src"].map((dir) => join(REPO, dir));

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.(test|stories)\.tsx?$/.test(name) ? [path] : [];
  });

const valueOf = (locale: unknown, key: string): unknown =>
  key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], locale);

const has = (locale: unknown, key: string): boolean => typeof valueOf(locale, key) === "string";

/** A literal may also be a prefix ("furniture.groups") completed at run time. */
const known = (locale: unknown, key: string): boolean => valueOf(locale, key) !== undefined;

/** Dotted strings that look like keys but are field keys of the properties panel. */
const NOT_KEYS = new Set(["finish.add"]);

const SECTIONS = new Set(Object.keys(ptBR));

const literalKeys = (): Set<string> => {
  const keys = new Set<string>();
  for (const file of ROOTS.flatMap(sources)) {
    for (const [, key = ""] of readFileSync(file, "utf8").matchAll(
      /["'`]([a-z][\w-]*(?:\.[\w-]+)+)["'`]/g,
    )) {
      if (SECTIONS.has(key.split(".")[0] ?? "") && !NOT_KEYS.has(key)) keys.add(key);
    }
  }
  return keys;
};

const catalogKeys = (): string[] => [
  ...FURNITURE_FAMILIES.map((f) => `furniture.${f.id}`),
  ...FURNITURE_FAMILIES.map((f) => `furniture.groups.${f.group}`),
  ...JOINERY_PRESETS.flatMap((p) => [`joinery.preset.${p.id}`, `joinery.groups.${p.group}`]),
  ...PANEL_ROLES.map((role) => `joinery.part.${role}`),
  ...DOOR_KINDS.map((kind) => `joinery.doors.${kind}`),
  ...JOINERY_MATERIALS.map((id) => `material.${id}`),
  ...TECHNICAL_SYMBOLS.map((s) => `symbol.${s.id}`),
  ...VIEW_KINDS.map((kind) => `views.kind.${kind}`),
  ...PLAN_TEMPLATES.map((template) => `views.template.${template}`),
  ...VIEW_STYLES.map((style) => `views.style.${style}`),
  ...VIEW_CATEGORIES.map((category) => `views.category.${category}`),
  ...["wall", "slab", "floor", "ceiling", "glass", "frame", "furniture"].map(
    (m) => `exchange.skpGroup.${m}`,
  ),
];

describe("i18n audit", () => {
  it("finds every literal key of the interface in both locales", () => {
    const keys = literalKeys();
    expect(keys.size).toBeGreaterThan(200);
    const missing = [...keys].filter((key) => !known(ptBR, key) || !known(en, key));
    expect(missing).toEqual([]);
  });

  it("names every catalog entry in both locales", () => {
    const missing = catalogKeys().filter((key) => !has(ptBR, key) || !has(en, key));
    expect(missing).toEqual([]);
  });
});
