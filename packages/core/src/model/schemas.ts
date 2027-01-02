/** Zod schemas: single source for validating model data that crosses a boundary (file, IPC). */
import { z } from "zod";
import type {
  AssetId,
  BlockId,
  ElementId,
  GroupId,
  LayerId,
  LevelId,
  ProjectId,
  TypeId,
} from "../ids.ts";
import { PHASES } from "./model.ts";
import {
  finishSchema,
  monochromeInkSchema,
  projectConcealedSchema,
  projectInfoSchema,
  PROJECT_MAX_FINISHES,
} from "../views/view-schemas.ts";
import type { Millimeters } from "../units.ts";

const uuid = z.uuid();

/** Imported materials a project holds at most (M8). */
export const PROJECT_MAX_MATERIALS = 500;
const unit = z.number().min(0).max(1);
const assetRef = uuid.transform((v) => v as AssetId);

export const projectMaterialSchema = z.object({
  name: z.string().min(1).max(100),
  color: assetRef,
  normal: assetRef.optional(),
  roughnessMap: assetRef.optional(),
  size: z.tuple([z.number().positive().max(50), z.number().positive().max(50)]).readonly(),
  roughness: unit,
  metalness: unit,
  average: z.tuple([unit, unit, unit]).readonly(),
});

export const projectSchema = z.object({
  id: uuid.transform((v) => v as ProjectId),
  name: z.string().min(1).max(200),
  latitude: z.number().min(-90).max(90).optional(),
  north: z
    .number()
    .min(-2 * Math.PI)
    .max(2 * Math.PI)
    .optional(),
  info: projectInfoSchema.optional(),
  finishes: z.array(finishSchema).max(PROJECT_MAX_FINISHES).readonly().optional(),
  materials: z.array(projectMaterialSchema).max(PROJECT_MAX_MATERIALS).readonly().optional(),
  ink: monochromeInkSchema.optional(),
  concealed: projectConcealedSchema.optional(),
});

export const levelSchema = z.object({
  id: uuid.transform((v) => v as LevelId),
  name: z.string().min(1).max(100),
  elevation: z
    .number()
    .min(-1_000_000)
    .max(1_000_000)
    .transform((v) => v as Millimeters),
  repeats: uuid.transform((v) => v as LevelId).optional(),
});

export const elementSchema = z.object({
  id: uuid.transform((v) => v as ElementId),
  kind: z.string().min(1).max(100),
  levelId: uuid.transform((v) => v as LevelId),
  props: z.record(z.string(), z.unknown()),
  layerId: uuid.transform((v) => v as LayerId).optional(),
  groupId: uuid.transform((v) => v as GroupId).optional(),
  phase: z.enum(PHASES).optional(),
});

export const typeSchema = z.object({
  id: uuid.transform((v) => v as TypeId),
  kind: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  props: z.record(z.string(), z.unknown()),
});

export const layerSchema = z.object({
  id: uuid.transform((v) => v as LayerId),
  name: z.string().min(1).max(100),
  visible: z.boolean(),
  locked: z.boolean(),
});

/** Limit on the parts of one block, so a crafted file cannot exhaust memory. */
export const BLOCK_MAX_PARTS = 100_000;

export const blockSchema = z.object({
  id: uuid.transform((v) => v as BlockId),
  name: z.string().min(1).max(100),
  parts: z
    .array(z.object({ kind: z.string().min(1).max(100), props: z.record(z.string(), z.unknown()) }))
    .max(BLOCK_MAX_PARTS),
});

/** Largest base image (32 MiB of bytes, as base64). */
export const ASSET_MAX_BASE64 = Math.ceil((32 * 1024 * 1024 * 4) / 3) + 4;

export const assetSchema = z.object({
  id: z.uuid().transform((v) => v as AssetId),
  mime: z.enum(["image/png", "image/jpeg", "model/vnd.grafita.mesh", "model/gltf-binary"]),
  data: z
    .string()
    .min(4)
    .max(ASSET_MAX_BASE64)
    .regex(/^[A-Za-z0-9+/]*={0,2}$/),
});
