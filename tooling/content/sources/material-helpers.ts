/** Short builders for the curated material lists. */
import type { MaterialSource, SourceName } from "./source-types.ts";
import {
  MATERIAL_CATEGORIES,
  type MaterialCategory,
} from "../../../packages/content/src/catalog-schema.ts";

const from = (source: SourceName) => (asset: string) => ({ source, asset }) as const;
export const acg = from("ambientcg");
export const ph = from("polyhaven");

type Extra = Omit<MaterialSource, "id" | "category" | "names" | "from">;

type From = { readonly source: SourceName; readonly asset: string } | undefined;
type MakeMaterial = (
  id: string,
  source: From,
  names: readonly [string, string, string],
  extra?: Extra,
) => MaterialSource;

const materialOf =
  (category: MaterialCategory): MakeMaterial =>
  (id, source, [pt, en, es], extra = {}) => ({
    id,
    category,
    names: { pt, en, es },
    ...(source === undefined ? {} : { from: source }),
    ...extra,
  });

/** A material fetched from a source, by category: `material.wood(id, source, [pt, en, es])`. */
export const material = Object.fromEntries(
  MATERIAL_CATEGORIES.map((c) => [c, materialOf(c)]),
) as Record<MaterialCategory, MakeMaterial>;

export const tile = (size: number) => ({ kind: "tile", size }) as const;
