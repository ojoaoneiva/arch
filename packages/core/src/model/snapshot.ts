/**
 * Plain, versioned representation of the model for storage (doc 04).
 * `fromSnapshot` treats its input as hostile (SEC-24): everything is validated by schema.
 */
import { z } from "zod";
import { err, ok, type Result } from "../result.ts";
import type { Model } from "./model.ts";
import { elementSchema, levelSchema, projectSchema } from "./schemas.ts";

/** Version of the model snapshot layout. Bump only with a migration. */
export const SNAPSHOT_VERSION = 1;

/** Hard limits so a crafted file cannot exhaust memory. */
export const SNAPSHOT_LIMITS = { levels: 1_000, elements: 1_000_000 } as const;

const snapshotSchema = z.object({
  version: z.literal(SNAPSHOT_VERSION),
  project: projectSchema,
  levels: z.array(levelSchema).max(SNAPSHOT_LIMITS.levels),
  elements: z.array(elementSchema).max(SNAPSHOT_LIMITS.elements),
});

export type ModelSnapshot = z.input<typeof snapshotSchema>;

export const toSnapshot = (model: Model): ModelSnapshot => ({
  version: SNAPSHOT_VERSION,
  project: model.project,
  levels: [...model.levels.values()],
  elements: [...model.elements.values()].map((e) => ({ ...e, props: { ...e.props } })),
});

export type SnapshotError =
  | { readonly code: "invalid-snapshot"; readonly issues: readonly string[] }
  | { readonly code: "dangling-level"; readonly id: string };

export const fromSnapshot = (data: unknown): Result<Model, SnapshotError> => {
  const parsed = snapshotSchema.safeParse(data);
  if (!parsed.success) {
    return err({
      code: "invalid-snapshot",
      issues: parsed.error.issues.slice(0, 20).map((i) => `${i.path.join(".")}: ${i.message}`),
    });
  }
  const levels = new Map(parsed.data.levels.map((l) => [l.id, l] as const));
  for (const element of parsed.data.elements) {
    if (!levels.has(element.levelId)) return err({ code: "dangling-level", id: element.levelId });
  }
  return ok({
    project: parsed.data.project,
    levels,
    elements: new Map(parsed.data.elements.map((e) => [e.id, e] as const)),
  });
};
