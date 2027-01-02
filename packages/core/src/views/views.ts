/**
 * Saved views and sheets (M3, doc 04 "Vistas, camadas e pranchas", ADR-030/050). A view stores
 * how to look at the model, never what it shows: the drawing is derived every time (rule 3).
 * A sheet places views on paper at their scale, with the title block filled from the project.
 */
import type { AssetId, ElementId, LevelId, SheetId, ViewId } from "../ids.ts";
import type { Phase } from "../model/phases.ts";
import type { Vec2, Vec3 } from "../vector.ts";

export const SCENE_PROJECTIONS = ["perspective", "orthographic"] as const;
/** M5C.5 (ADR-056): grey, the two models and realistic; porcelain and shaded are the M2 styles. */
export const SCENE_STYLES = [
  "white",
  "brutalist",
  "garden",
  "monochrome",
  "grey",
  "model-paper",
  "model-wood",
  "realistic",
  "wireframe",
  "porcelain",
  "shaded",
] as const;

/**
 * A saved 3D view (M5B.3, doc 08 "Câmera"): where the camera stands and looks, and the
 * projection, style and sun it was taken with. The model is not copied: the view still derives
 * the solids from it, so a saved scene follows every later change.
 */
export interface Scene3d {
  readonly eye: Vec3;
  readonly target: Vec3;
  readonly projection: (typeof SCENE_PROJECTIONS)[number];
  readonly style: (typeof SCENE_STYLES)[number];
  readonly sun: boolean;
  /** 1 to 12. */
  readonly month: number;
  /** Solar hour, 0 to 24 (night below the horizon, M7.5). */
  readonly hour: number;
  /** The cut plane (M5C.6, ADR-057): what lies on its near side is hidden. */
  readonly cut?: SceneCut | undefined;
  /** Pavimentos explodidos (M5C.10): each level raised this much more than the one below. */
  readonly explode?: number | undefined;
  /** Lines joining the exploded levels (M10.28); the style decides when absent. */
  readonly links?: boolean | undefined;
  /** Pavimento isolado (M10.20, ADR-071): only this level is shown, without its lid. */
  readonly level?: LevelId | undefined;
  /** Weather of the realistic view and render (M7.6, ADR-060); clear when absent. */
  readonly weather?: (typeof SCENE_WEATHERS)[number] | undefined;
  /** Wind in the vegetation, 0 (calm, when absent) to 1. */
  readonly wind?: number | undefined;
  /** Exposure compensation in stops (EV), −3 to 3; 0 when absent. */
  readonly exposure?: number | undefined;
  /** Multiplies every lamp of the realistic view (M11.6), 0 to 4; 1 when absent. */
  readonly lamps?: number | undefined;
  /** The water stands still (M11.13). */
  readonly stillWater?: boolean | undefined;
  /** Vertical angle of view in degrees (M10.16): a small one is a long lens; 45 when absent. */
  readonly lens?: number | undefined;
}

export const SCENE_WEATHERS = ["clear", "partly-cloudy", "overcast", "fog", "rain"] as const;

export const SCENE_CUT_DIRECTIONS = ["longitudinal", "transversal", "horizontal"] as const;

/**
 * A 3D view's cut plane: longitudinal planes run along x and keep larger y, transversal ones
 * run along y and keep larger x, a horizontal one keeps what is below; `position` is where the
 * plane crosses its axis, in millimetres.
 */
export interface SceneCut {
  readonly direction: (typeof SCENE_CUT_DIRECTIONS)[number];
  readonly position: number;
  /** Keeps the other side of the plane (M11.3); absent keeps the usual one. */
  readonly flipped?: boolean | undefined;
  /** Whether the plane itself is drawn (M11.2); it cuts all the same. Drawn when absent. */
  readonly visible?: boolean | undefined;
}

/** Plan and ceiling look down at a level; section and elevation look across a line. */
/** "joinery": the detail drawing of one cabinet run (M4.3), see JoineryView. */
/** "3d": a saved 3D scene (M5B.3), its camera and its sun, see Scene3d. */
export const VIEW_KINDS = ["plan", "ceiling", "section", "elevation", "joinery", "3d"] as const;
export type ViewKind = (typeof VIEW_KINDS)[number];

/**
 * What a plan is for (M3.8): each template shows its own categories and annotations.
 * `general` is the working plan; the others are the technical interior plans.
 */
export const PLAN_TEMPLATES = ["general", "base", "finishes", "electrical", "lighting"] as const;
export type PlanTemplate = (typeof PLAN_TEMPLATES)[number];

/** Graphic styles of the 2D views (M3.2). */
/** M10 (ADR-073 to ADR-078): `presentation` is shown as Preto e branco since M10.29. */
export const VIEW_STYLES = [
  "technical",
  "executive",
  "humanized",
  "presentation",
  "soft",
  "sage",
  "brutalist",
  "garden",
  "monochrome",
] as const;
export type ViewStyle = (typeof VIEW_STYLES)[number];

/**
 * The ink of the Monocromático style (M10.28, ADR-075): every tone is a mix of this one colour
 * with white; `fill` goes from light faces (0, the line leads) to full ones (1).
 */
export interface MonochromeInk {
  /** Six hexadecimal digits, "#173289". */
  readonly color: string;
  readonly fill: number;
}
export const DEFAULT_INK: MonochromeInk = { color: "#173289", fill: 0 };

/**
 * A section seen in one-point perspective (M10.23, ADR-073): the cut plane keeps its true size
 * and what lies behind shrinks towards the vanishing point. Absent parts take their defaults.
 */
export interface ViewPerspective {
  /** Vanishing point on the drawing: along the line and height, in millimetres. */
  readonly vanish?: Vec2 | undefined;
  /** The viewer's distance from the cut plane, in millimetres. */
  readonly distance?: number | undefined;
}

/** Categories a view can hide (M3.2); each element kind belongs to one (views package). */
export const VIEW_CATEGORIES = [
  "walls",
  "openings",
  "surfaces",
  "rooms",
  "furniture",
  "electrical",
  "lighting",
  "annotations",
  "drawing",
  "comments",
  "people",
] as const;
export type ViewCategory = (typeof VIEW_CATEGORIES)[number];

/** The line a section or elevation looks across: it looks to the left of a -> b. */
export interface ViewLine {
  readonly a: Vec2;
  readonly b: Vec2;
}

export interface View {
  readonly id: ViewId;
  readonly name: string;
  readonly kind: ViewKind;
  /** The level a plan shows; for a section or elevation, the level its marker is drawn on. */
  readonly levelId: LevelId;
  readonly template: PlanTemplate;
  readonly style: ViewStyle;
  /** Scale denominator: 50 is 1:50. */
  readonly scale: number;
  /** Renovation phases shown; all when absent (M2.9). */
  readonly phases?: readonly Phase[] | undefined;
  readonly hidden: readonly ViewCategory[];
  /** Elements hidden in this view alone (M11.4, ADR-080). */
  readonly concealed?: readonly ElementId[] | undefined;
  /** Section and elevation only. */
  readonly line?: ViewLine | undefined;
  /** How far a section or elevation sees beyond its line, in millimetres. */
  readonly depth?: number | undefined;
  /** Joinery detail only: the cabinet run it details. */
  readonly element?: ElementId | undefined;
  /** 3D view only. */
  readonly scene?: Scene3d | undefined;
  /** Sheets and PDF leave out the style's background colour (M10.24); painted when absent. */
  readonly plainBackground?: boolean | undefined;
  /** Plan only: the levels below show where this one does not cover them (M10.32). */
  readonly showBelow?: boolean | undefined;
  /** Section and elevation only; orthogonal when absent (M10.23). */
  readonly perspective?: ViewPerspective | undefined;
  /** "Cor só nesta vista": the view's own ink in the Monocromático style (M10.28). */
  readonly ink?: MonochromeInk | undefined;
  /** Whether people show, whatever the style (M10.27); the style decides when absent. */
  readonly people?: boolean | undefined;
}

/** The usual scales of architecture drawings (ADR-058), as the denominator of 1:n. */
export const STANDARD_SCALES = [
  1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000,
] as const;
export const DEFAULT_VIEW_SCALE = 50;
export const DEFAULT_VIEW_DEPTH = 10_000;

/** ISO 216 A series, landscape, in millimetres. */
export const SHEET_SIZES = {
  A0: { width: 1189, height: 841 },
  A1: { width: 841, height: 594 },
  A2: { width: 594, height: 420 },
  A3: { width: 420, height: 297 },
  A4: { width: 297, height: 210 },
} as const;
export type SheetSize = keyof typeof SHEET_SIZES;

/** A view placed on a sheet: its centre on the paper, in paper millimetres. */
export interface Viewport {
  readonly view: ViewId;
  readonly center: Vec2;
}

export interface Sheet {
  readonly id: SheetId;
  /** Sheet number in the set, as printed in the title block ("E01"). */
  readonly number: string;
  readonly name: string;
  readonly size: SheetSize;
  readonly viewports: readonly Viewport[];
  /** Current revision ("R00"). */
  readonly revision: string;
  /** Issue date, ISO yyyy-mm-dd. */
  readonly date: string;
  /** Revisions issued (M5.6), oldest first; printed above the title block. */
  readonly revisions?: readonly SheetRevision[] | undefined;
}

export const SHEET_MAX_REVISIONS = 50;

export interface SheetRevision {
  readonly code: string;
  /** ISO yyyy-mm-dd, or "" when the sheet had no date. */
  readonly date: string;
  readonly description: string;
}

/** The code after `code`: R00 → R01, R9 → R10, A → A1 (digits at the end count up). */
export const nextRevisionCode = (code: string): string => {
  const match = /^(.*?)(\d+)$/.exec(code);
  if (match === null) return code === "" ? "R01" : `${code}1`;
  const [, prefix = "", digits = ""] = match;
  return prefix + String(Number(digits) + 1).padStart(digits.length, "0");
};

/**
 * Title block fields that belong to the project (M3.5, board "Carimbo padrão"). Sheet number,
 * drawing titles, scale, date and revision come from the sheet and are never typed here.
 */
export interface ProjectInfo {
  readonly stage: string;
  readonly client: string;
  readonly address: string;
  readonly responsible: string;
  readonly registration: string;
  readonly designer: string;
  readonly office: string;
  readonly logo?: AssetId | undefined;
}

export const EMPTY_PROJECT_INFO: ProjectInfo = {
  stage: "",
  client: "",
  address: "",
  responsible: "",
  registration: "",
  designer: "",
  office: "",
};

/** Finish surfaces a room can be coded with (M3.8, plan of finishes). */
export const FINISH_KINDS = ["floor", "wall", "ceiling", "baseboard"] as const;
export type FinishKind = (typeof FINISH_KINDS)[number];

/** One finish of the project's list: the code shown in plans and its description. */
export interface Finish {
  readonly code: string;
  readonly kind: FinishKind;
  readonly name: string;
}
