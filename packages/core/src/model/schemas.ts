/** Zod schemas: single source for validating model data that crosses a boundary (file, IPC). */
import { z } from "zod";
import type { ElementId, LevelId, ProjectId } from "../ids.ts";
import type { Millimeters } from "../units.ts";

const uuid = z.uuid();

export const projectSchema = z.object({
  id: uuid.transform((v) => v as ProjectId),
  name: z.string().min(1).max(200),
});

export const levelSchema = z.object({
  id: uuid.transform((v) => v as LevelId),
  name: z.string().min(1).max(100),
  elevation: z
    .number()
    .min(-1_000_000)
    .max(1_000_000)
    .transform((v) => v as Millimeters),
});

export const elementSchema = z.object({
  id: uuid.transform((v) => v as ElementId),
  kind: z.string().min(1).max(100),
  levelId: uuid.transform((v) => v as LevelId),
  props: z.record(z.string(), z.unknown()),
});
