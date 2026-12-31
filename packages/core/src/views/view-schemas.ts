/** Zod schemas of views, sheets and project info: they cross the file boundary (SEC-24). */
import { z } from "zod";
import type { AssetId, ElementId, LevelId, SheetId, ViewId } from "../ids.ts";
import { PHASES } from "../model/model.ts";
import { pointSchema } from "../elements/plan-geometry.ts";
import {
  FINISH_KINDS,
  PLAN_TEMPLATES,
  SHEET_SIZES,
  VIEW_CATEGORIES,
  VIEW_KINDS,
  SHEET_MAX_REVISIONS,
  VIEW_STYLES,
  SCENE_PROJECTIONS,
  SCENE_STYLES,
  SCENE_CUT_DIRECTIONS,
  SCENE_WEATHERS,
  type SheetSize,
} from "./views.ts";

/** Printable text on one line: no control characters (they would corrupt PDF and DXF). */
export const plainText = (max: number): z.ZodString =>
  z
    .string()
    .max(max)
    .refine((s) => !Array.from(s).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127), {
      error: "control characters",
    });

/** Viewports on one sheet; a sheet with more is not a drawing anybody prints. */
export const SHEET_MAX_VIEWPORTS = 64;

const coordinate = z.number().min(-1e9).max(1e9);
const point3 = z.object({ x: coordinate, y: coordinate, z: coordinate });

const sceneSchema = z.object({
  eye: point3,
  target: point3,
  projection: z.enum(SCENE_PROJECTIONS),
  style: z.enum(SCENE_STYLES),
  sun: z.boolean(),
  month: z.number().int().min(1).max(12),
  hour: z.number().min(0).max(24),
  cut: z
    .object({
      direction: z.enum(SCENE_CUT_DIRECTIONS),
      position: coordinate,
      flipped: z.boolean().optional(),
      visible: z.boolean().optional(),
    })
    .optional(),
  explode: z.number().min(0).max(100_000).optional(),
  links: z.boolean().optional(),
  level: z
    .uuid()
    .transform((v) => v as LevelId)
    .optional(),
  weather: z.enum(SCENE_WEATHERS).optional(),
  wind: z.number().min(0).max(1).optional(),
  exposure: z.number().min(-3).max(3).optional(),
  lamps: z.number().min(0).max(4).optional(),
  stillWater: z.boolean().optional(),
  lens: z.number().min(5).max(90).optional(),
});

/** Elements one view can hide; past this a category or a layer is the tool. */
export const VIEW_MAX_CONCEALED = 100_000;
const concealedSchema = z
  .array(z.uuid().transform((v) => v as ElementId))
  .max(VIEW_MAX_CONCEALED)
  .readonly();
export const projectConcealedSchema = z.object({
  plan: concealedSchema.optional(),
  scene: concealedSchema.optional(),
});

export const monochromeInkSchema = z.object({
  color: z.string().regex(/^#[0-9a-f]{6}$/iu, { error: "a colour needs six hexadecimal digits" }),
  fill: z.number().min(0).max(1),
});

const perspectiveSchema = z.object({
  vanish: pointSchema.optional(),
  distance: z.number().min(100).max(10_000_000).optional(),
});

export const viewSchema = z
  .object({
    id: z.uuid().transform((v) => v as ViewId),
    name: plainText(100).pipe(z.string().min(1)),
    kind: z.enum(VIEW_KINDS),
    levelId: z.uuid().transform((v) => v as LevelId),
    template: z.enum(PLAN_TEMPLATES),
    style: z.enum(VIEW_STYLES),
    scale: z.number().int().min(1).max(10_000),
    phases: z.array(z.enum(PHASES)).max(PHASES.length).readonly().optional(),
    hidden: z.array(z.enum(VIEW_CATEGORIES)).max(VIEW_CATEGORIES.length).readonly(),
    concealed: concealedSchema.optional(),
    line: z.object({ a: pointSchema, b: pointSchema }).optional(),
    depth: z.number().positive().max(1_000_000).optional(),
    element: z
      .uuid()
      .transform((v) => v as ElementId)
      .optional(),
    scene: sceneSchema.optional(),
    plainBackground: z.boolean().optional(),
    showBelow: z.boolean().optional(),
    perspective: perspectiveSchema.optional(),
    ink: monochromeInkSchema.optional(),
    people: z.boolean().optional(),
  })
  .refine((v) => (v.kind === "3d") === (v.scene !== undefined), {
    error: "a 3D view needs its scene, other views none",
  })
  .refine((v) => (v.kind === "joinery") === (v.element !== undefined), {
    error: "a joinery detail needs its element, other views none",
  })
  .refine((v) => (v.kind === "section" || v.kind === "elevation") === (v.line !== undefined), {
    error: "a section or elevation needs a line, a plan none",
  })
  .refine(
    (v) => v.line === undefined || Math.hypot(v.line.b.x - v.line.a.x, v.line.b.y - v.line.a.y) > 1,
    {
      error: "degenerate view line",
    },
  );

const paperPoint = z.object({
  x: z.number().min(-2000).max(2000),
  y: z.number().min(-2000).max(2000),
});

export const sheetSchema = z.object({
  id: z.uuid().transform((v) => v as SheetId),
  number: plainText(20),
  name: plainText(100).pipe(z.string().min(1)),
  size: z.enum(Object.keys(SHEET_SIZES) as [SheetSize, ...SheetSize[]]),
  viewports: z
    .array(z.object({ view: z.uuid().transform((v) => v as ViewId), center: paperPoint }))
    .max(SHEET_MAX_VIEWPORTS)
    .readonly(),
  revision: plainText(20),
  date: z.union([z.literal(""), z.iso.date()]),
  revisions: z
    .array(
      z.object({
        code: plainText(20),
        date: z.union([z.literal(""), z.iso.date()]),
        description: plainText(200),
      }),
    )
    .max(SHEET_MAX_REVISIONS)
    .readonly()
    .optional(),
});

export const projectInfoSchema = z.object({
  stage: plainText(100),
  client: plainText(200),
  address: plainText(200),
  responsible: plainText(200),
  registration: plainText(100),
  designer: plainText(200),
  office: plainText(100),
  logo: z
    .uuid()
    .transform((v) => v as AssetId)
    .optional(),
});

export const finishSchema = z.object({
  code: plainText(10).pipe(z.string().min(1)),
  kind: z.enum(FINISH_KINDS),
  name: plainText(200),
});

export const PROJECT_MAX_FINISHES = 1_000;
