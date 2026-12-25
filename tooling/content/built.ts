/** Entries each pipeline step has built, kept between runs in `.cache/content/built/`. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CatalogEntry } from "../../packages/content/src/catalog-schema.ts";
import { CACHE } from "./fetch.ts";

const BUILT = join(CACHE, "built");

export const readBuilt = <T extends CatalogEntry>(step: string): Map<string, T> => {
  const path = join(BUILT, `${step}.json`);
  const list = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T[]) : [];
  return new Map(list.map((e) => [e.id, e]));
};

export const writeBuilt = (step: string, entries: ReadonlyMap<string, CatalogEntry>): void => {
  mkdirSync(BUILT, { recursive: true });
  writeFileSync(join(BUILT, `${step}.json`), JSON.stringify([...entries.values()], null, 1));
};
