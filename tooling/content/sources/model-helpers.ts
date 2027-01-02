/**
 * Model source makers by category (M8): `ph.tree(id, asset, [pt, en, es], extra)` for a Poly
 * Haven model, `generated.palm(id, generator, names, extra)` for one the pipeline builds.
 */
import type { ModelSource } from "./source-types.ts";
import {
  MODEL_CATEGORIES,
  type ModelCategory,
} from "../../../packages/content/src/catalog-schema.ts";

type MakeModel = (
  id: string,
  from: string,
  names: readonly [string, string, string],
  extra?: Partial<ModelSource>,
) => ModelSource;

const byCategory = (
  make: (category: ModelCategory) => MakeModel,
): Readonly<Record<ModelCategory, MakeModel>> =>
  Object.fromEntries(MODEL_CATEGORIES.map((c) => [c, make(c)])) as Record<ModelCategory, MakeModel>;

/** A Poly Haven model: `from` is its asset name there. */
export const ph = byCategory((category) => (id, asset, [pt, en, es], extra = {}) => ({
  id,
  category,
  names: { pt, en, es },
  from: { source: "polyhaven", asset },
  ...extra,
}));

/** A model the pipeline generates (generators/), split into its variants: `from` names the generator. */
export const generated = byCategory((category) => (id, generator, [pt, en, es], extra = {}) => ({
  id,
  category,
  names: { pt, en, es },
  from: { generator },
  split: true,
  ...extra,
}));

/** A plant made in Blender with its own three levels of detail (ADR-087): `from` names its file. */
export const authored = byCategory((category) => (id, file, [pt, en, es], extra = {}) => ({
  id,
  category,
  names: { pt, en, es },
  from: { authored: file },
  ...extra,
}));
