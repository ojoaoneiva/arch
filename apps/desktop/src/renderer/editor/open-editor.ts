/**
 * Builds an editor session from a project snapshot sent by the platform. The snapshot is
 * validated again (SEC-24). A project without levels gets a ground level first, through a
 * command so the rule "every change is a Command" holds, but outside the undo history.
 */
import {
  addLevel,
  createDefinitionRegistry,
  createDocument,
  err,
  fromSnapshot,
  mm,
  newLevelId,
  ok,
  PLAN_ELEMENT_DEFINITIONS,
  BIM_ELEMENT_DEFINITIONS,
  type CommandContext,
  type CommandError,
  type LevelId,
  type Model,
  type ModelSnapshot,
  type Result,
} from "@grafita/core";
import {
  BIM_SOLIDS,
  bimPlans,
  createDimensionPlan,
  createMarkerPlans,
  createScaleBarPlan,
  northArrowPlan,
  createTerrainPlan,
  createPlanRegistry,
  createSolidRegistry,
  PLAIN_FORMAT,
  PLAN_REPRESENTATIONS,
  type ViewFormat,
} from "@grafita/views";
import { createEditorSession, type EditorSession } from "./editor-session.ts";
import { DEFAULT_TOOL, TOOLS } from "./tools/tool-registry.ts";
import { bimTools } from "./tools/bim/bim-tools.ts";

export interface EditorOptions {
  /** Name for the ground level when the project has none, already translated. */
  readonly groundLevelName: string;
  readonly onCommandError: (error: CommandError) => void;
  /** Room areas on the plan, formatted for the interface language ("12,40 m²"). */
  readonly formatArea?: (squareMetres: number) => string;
  /** Default name of the n-th room, translated. */
  readonly roomName?: (n: number) => string;
  /** Numbers, dates and words drawn in views and sheets, in the interface language (M3). */
  readonly viewFormat?: ViewFormat;
  /** Names of new views, translated (M3). */
  readonly translate?: (key: string, values?: Readonly<Record<string, string>>) => string;
}

export type OpenEditorError = { readonly code: "invalid-project" };

const definitions = createDefinitionRegistry([
  ...PLAN_ELEMENT_DEFINITIONS,
  ...BIM_ELEMENT_DEFINITIONS,
]);

const solids = createSolidRegistry(BIM_SOLIDS);

/**
 * The level a project opens on: the one with the most elements (where the work is, M5C.10: the
 * pavimento tipo of a building, not its site), the lowest of those that tie.
 */
const busiestLevel = (model: Model): LevelId | undefined => {
  const counts = new Map<LevelId, number>();
  for (const e of model.elements.values()) counts.set(e.levelId, (counts.get(e.levelId) ?? 0) + 1);
  const levels = [...model.levels.values()].sort((a, b) => a.elevation - b.elevation);
  const most = (id: LevelId) => counts.get(id) ?? 0;
  return levels.reduce<LevelId | undefined>(
    (best, level) => (best === undefined || most(level.id) > most(best) ? level.id : best),
    undefined,
  );
};

const withGroundLevel = (
  model: Model,
  name: string,
  context: CommandContext,
): Result<{ readonly model: Model; readonly levelId: LevelId }, OpenEditorError> => {
  const busiest = busiestLevel(model);
  if (busiest !== undefined) return ok({ model, levelId: busiest });
  const level = { id: newLevelId(), name, elevation: mm(0) };
  const added = addLevel(level).apply(model, context);
  return added.ok
    ? ok({ model: added.value.model, levelId: level.id })
    : err({ code: "invalid-project" });
};

export const openEditor = (
  snapshot: ModelSnapshot,
  options: EditorOptions,
): Result<EditorSession, OpenEditorError> => {
  if (!definitions.ok) return err({ code: "invalid-project" });
  const context: CommandContext = { registry: definitions.value };
  const model = fromSnapshot(snapshot);
  if (!model.ok) return err({ code: "invalid-project" });
  const prepared = withGroundLevel(model.value, options.groundLevelName, context);
  if (!prepared.ok) return prepared;
  const area = options.formatArea ?? options.viewFormat?.area ?? ((m2) => m2.toFixed(2));
  const format = options.viewFormat ?? PLAIN_FORMAT;
  const level = (mm: number): string =>
    `${mm >= 0 ? "+" : "-"}${format.decimal(Math.abs(mm) / 1000, 2)}`;
  const labels = {
    up: format.text("plan.stairUp"),
    slope: (percent: number) => `i = ${format.decimal(percent, 1)}%`,
  };
  const plans = createPlanRegistry([
    ...PLAN_REPRESENTATIONS,
    createDimensionPlan(format.length),
    ...bimPlans(area, labels),
    ...createMarkerPlans(level),
    northArrowPlan,
    createScaleBarPlan((metres) => format.decimal(metres, metres % 1 === 0 ? 0 : 1)),
    createTerrainPlan(level),
  ]);
  return ok(
    createEditorSession({
      document: createDocument(prepared.value.model, context),
      levelId: prepared.value.levelId,
      definitions: definitions.value,
      plans,
      solids,
      format,
      tools: new Map([
        ...TOOLS,
        ...bimTools({
          room: options.roomName ?? String,
          translate:
            options.translate ?? ((key, values) => [key, ...Object.values(values ?? {})].join(" ")),
        }),
      ]),
      defaultTool: DEFAULT_TOOL,
      onCommandError: options.onCommandError,
    }),
  );
};
