/**
 * Plain, versioned representation of the model for storage (doc 04).
 * `fromSnapshot` treats its input as hostile (SEC-24): everything is validated by schema.
 * Older layouts are migrated forward on read (v1 had no layers nor blocks, v2 no assets, v3 no
 * types: it receives the standard ones; v4 no views nor sheets);
 * never backwards.
 */
import { z } from "zod";
import { err, ok, type Result } from "../result.ts";
import type { Model } from "./model.ts";
import {
  assetSchema,
  blockSchema,
  elementSchema,
  layerSchema,
  levelSchema,
  projectSchema,
  typeSchema,
} from "./schemas.ts";
import { sheetSchema, viewSchema } from "../views/view-schemas.ts";
import { STANDARD_TYPES } from "./standard-types.ts";

/** Version of the model snapshot layout. Bump only with a migration. */
export const SNAPSHOT_VERSION = 5;

/** Hard limits so a crafted file cannot exhaust memory. */
export const SNAPSHOT_LIMITS = {
  levels: 1_000,
  elements: 1_000_000,
  layers: 10_000,
  blocks: 10_000,
  assets: 1_000,
  types: 10_000,
  views: 10_000,
  sheets: 10_000,
} as const;

const snapshotSchema = z.object({
  version: z.literal(SNAPSHOT_VERSION),
  project: projectSchema,
  levels: z.array(levelSchema).max(SNAPSHOT_LIMITS.levels),
  layers: z.array(layerSchema).max(SNAPSHOT_LIMITS.layers),
  blocks: z.array(blockSchema).max(SNAPSHOT_LIMITS.blocks),
  assets: z.array(assetSchema).max(SNAPSHOT_LIMITS.assets),
  types: z.array(typeSchema).max(SNAPSHOT_LIMITS.types),
  elements: z.array(elementSchema).max(SNAPSHOT_LIMITS.elements),
  views: z.array(viewSchema).max(SNAPSHOT_LIMITS.views),
  sheets: z.array(sheetSchema).max(SNAPSHOT_LIMITS.sheets),
});

export type ModelSnapshot = z.input<typeof snapshotSchema>;

/** Each step brings one older layout forward; the schema judges the result. */
const MIGRATIONS: Readonly<Record<number, (record: Record<string, unknown>) => object>> = {
  1: (record) => ({ ...record, version: 2, layers: [], blocks: [] }),
  2: (record) => ({ ...record, version: 3, assets: [] }),
  3: (record) => ({ ...record, version: 4, types: STANDARD_TYPES }),
  4: (record) => ({ ...record, version: 5, views: [], sheets: [] }),
};

const migrate = (data: unknown): unknown => {
  let current = data;
  for (;;) {
    if (typeof current !== "object" || current === null) return current;
    const record = current as Record<string, unknown>;
    const step = MIGRATIONS[Number(record["version"])];
    if (step === undefined) return current;
    current = step(record);
  }
};

export const toSnapshot = (model: Model): ModelSnapshot => ({
  version: SNAPSHOT_VERSION,
  project: model.project,
  levels: [...model.levels.values()],
  layers: [...model.layers.values()],
  blocks: [...model.blocks.values()].map((b) => ({ ...b, parts: b.parts.map((p) => ({ ...p })) })),
  assets: [...model.assets.values()],
  types: [...model.types.values()].map((t) => ({ ...t, props: { ...t.props } })),
  elements: [...model.elements.values()].map((e) => ({ ...e, props: { ...e.props } })),
  views: [...model.views.values()],
  sheets: [...model.sheets.values()],
});

export type SnapshotError =
  | { readonly code: "invalid-snapshot"; readonly issues: readonly string[] }
  | { readonly code: "dangling-level"; readonly id: string }
  | { readonly code: "dangling-layer"; readonly id: string }
  | { readonly code: "dangling-view"; readonly id: string };

type Parsed = z.output<typeof snapshotSchema>;

const danglingReference = (data: Parsed): SnapshotError | undefined => {
  const levels = new Set(data.levels.map((l) => l.id));
  const layers = new Set(data.layers.map((l) => l.id));
  for (const element of data.elements) {
    if (!levels.has(element.levelId)) return { code: "dangling-level", id: element.levelId };
    if (element.layerId !== undefined && !layers.has(element.layerId)) {
      return { code: "dangling-layer", id: element.layerId };
    }
  }
  for (const view of data.views) {
    if (!levels.has(view.levelId)) return { code: "dangling-level", id: view.levelId };
  }
  const views = new Set(data.views.map((v) => v.id));
  for (const sheet of data.sheets) {
    const missing = sheet.viewports.find((viewport) => !views.has(viewport.view));
    if (missing !== undefined) return { code: "dangling-view", id: missing.view };
  }
  return undefined;
};

/** Drops absent optional keys, so a parsed element equals the one that was written. */
const compact = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

export const fromSnapshot = (data: unknown): Result<Model, SnapshotError> => {
  const parsed = snapshotSchema.safeParse(migrate(data));
  if (!parsed.success) {
    return err({
      code: "invalid-snapshot",
      issues: parsed.error.issues.slice(0, 20).map((i) => `${i.path.join(".")}: ${i.message}`),
    });
  }
  const dangling = danglingReference(parsed.data);
  if (dangling !== undefined) return err(dangling);
  return ok({
    project: compact(parsed.data.project),
    levels: new Map(parsed.data.levels.map((l) => [l.id, l] as const)),
    layers: new Map(parsed.data.layers.map((l) => [l.id, l] as const)),
    blocks: new Map(parsed.data.blocks.map((b) => [b.id, b] as const)),
    assets: new Map(parsed.data.assets.map((a) => [a.id, a] as const)),
    types: new Map(parsed.data.types.map((t) => [t.id, t] as const)),
    elements: new Map(parsed.data.elements.map((e) => [e.id, compact(e)] as const)),
    views: new Map(parsed.data.views.map((v) => [v.id, compact(v)] as const)),
    sheets: new Map(parsed.data.sheets.map((s) => [s.id, s] as const)),
  });
};
