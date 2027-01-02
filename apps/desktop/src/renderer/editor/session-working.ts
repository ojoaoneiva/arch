/**
 * The editor session's interface state and the driver that feeds tool steps into it. Kept
 * apart from editor-session.ts so each file stays small; nothing here is model data (rule 1).
 */
import {
  onLayer,
  seriesSource,
  withGroupMates,
  type CommandError,
  type ElementId,
  type GroupId,
  type LayerId,
  type DefinitionRegistry,
  type LevelId,
  type Model,
  type Phase,
  type ProjectDocument,
  type Vec2,
} from "@grafita/core";
import {
  type ImagePlacement,
  snapPoint,
  type DrawingPrimitive,
  type SnapKind,
  type SnapOptions,
} from "@grafita/views";
import { hintOnly, NO_PREVIEW, type Tool, type ToolContext, type ToolStep } from "./tools/tool.ts";
import { INITIAL_DEFAULTS, type BimDefaults } from "./tools/bim/bim-defaults.ts";
import { EMPTY_SPACE, type SpacePlace, type SpaceView } from "./space/space-types.ts";
import type { Inks, Paper } from "@grafita/render2d";
import { WORKING } from "./drawing-inks.ts";
import type { Pane } from "./conceal-place.ts";
import { INITIAL_SCENE, type SceneState } from "./scene-state.ts";
import { NO_EYE, type PlacedTones } from "./drawing-tones.ts";
import { LEVEL_TARGET, type ViewSetup, type ViewTarget } from "./view-target.ts";

export const UNAVAILABLE_HINT = "hint.unavailable";

export const noTool: Tool = {
  start: () => hintOnly(UNAVAILABLE_HINT),
  pointerDown: () => hintOnly(UNAVAILABLE_HINT),
  pointerMove: () => hintOnly(UNAVAILABLE_HINT),
};

export interface SessionSetup extends ViewSetup {
  readonly document: ProjectDocument;
  /** The level shown first; the session can move to another (M2.1). */
  readonly levelId: LevelId;
  /** Element definitions, to find what depends on what (a door on its wall). */
  readonly definitions: DefinitionRegistry;
  readonly onCommandError: (error: CommandError) => void;
}

/** What the tools and the canvas see; changes only through commands, undo/redo or the tool. */
export interface Working {
  /** Everything drawn (hidden layers are already left out). */
  readonly primitives: readonly DrawingPrimitive[];
  /** What a click may pick: the drawing minus locked layers. */
  readonly pickable: readonly DrawingPrimitive[];
  /** Base images under the drawing (M1.7). */
  readonly images: readonly ImagePlacement[];
  /** The styles the drawing is inked with, and the backgrounds under it (M10.24). */
  readonly inks: Inks;
  readonly papers: readonly Paper[];
  /** Pictures of the 3D engine under a section's lines, and its vanishing point (M10.23). */
  readonly tones: readonly PlacedTones[];
  readonly vanish: Vec2 | undefined;
  readonly selection: ReadonlySet<ElementId>;
  readonly tool: Tool;
  readonly step: ToolStep;
  readonly guides: readonly DrawingPrimitive[];
  readonly snapKind: SnapKind | undefined;
  readonly cursor: Vec2 | undefined;
  readonly tolerance: number;
  readonly additive: boolean;
  readonly options: SnapOptions;
  readonly currentLayer: LayerId | undefined;
  /** The level the plan shows and tools draw on. */
  readonly levelId: LevelId;
  /** Renovation phases shown (M2.9); undefined shows every phase. */
  readonly phases: ReadonlySet<Phase> | undefined;
  /** Room separators drawn on the plan ("Linhas ocultas", M5B.9). */
  readonly separators: boolean;
  readonly defaults: BimDefaults;
  /** What is shown (M3): the level plan, a saved view or a sheet. */
  readonly target: ViewTarget;
  /** Counts finished insertions: the interface returns to Selecionar when it moves (M5B). */
  readonly finished: number;
  /** Command id of the active tool (the canvas cursor depends on it). */
  readonly toolId: string | undefined;
  /** What the 3D view shows of the editing (M10.6 to M10.11). */
  readonly space: SpaceView;
  /** Where the 3D pointer works; none while the pointer is on the plan. */
  readonly place: SpacePlace | undefined;
  /** The 3D view's settings, extent and cut plane (M11.3). */
  readonly scene: SceneState;
  /** The pane last worked on, and the one that shows what it hides (M11.5). */
  readonly pane: Pane;
  readonly revealing: Pane | undefined;
}

/** The session's mutable state lives here, replaced as a whole on every change. */
export interface WorkingStore {
  readonly get: () => Working;
  readonly set: (patch: Partial<Working>) => void;
}

export const createWorkingStore = (initial: Working): WorkingStore => {
  let current = initial;
  return {
    get: () => current,
    set: (patch) => {
      current = { ...current, ...patch };
    },
  };
};

export const initialWorking = (
  primitives: readonly DrawingPrimitive[],
  levelId: LevelId,
): Working => ({
  primitives,
  pickable: primitives,
  images: [],
  ...WORKING,
  ...NO_EYE,
  selection: new Set(),
  tool: noTool,
  step: hintOnly(UNAVAILABLE_HINT),
  guides: NO_PREVIEW,
  snapKind: undefined,
  cursor: undefined,
  tolerance: 0,
  additive: false,
  options: { objects: true, ortho: false },
  currentLayer: undefined,
  levelId,
  phases: undefined,
  separators: false,
  defaults: INITIAL_DEFAULTS,
  target: LEVEL_TARGET,
  finished: 0,
  toolId: undefined,
  space: EMPTY_SPACE,
  place: undefined,
  scene: INITIAL_SCENE,
  pane: "plan",
  revealing: undefined,
});

/** Whether an element sits on a locked layer (then it cannot be picked or selected). */
export const isLocked = (model: Model, id: ElementId): boolean => {
  const layerId = model.elements.get(id)?.layerId;
  return layerId !== undefined && model.layers.get(layerId)?.locked === true;
};

/**
 * A selection grows to whole groups and drops locked or deleted elements. Inside an entered
 * group (M10.10) its elements are picked one by one.
 */
export const normalizeSelection = (
  model: Model,
  selection: ReadonlySet<ElementId>,
  entered?: GroupId,
): ReadonlySet<ElementId> => {
  const alone = (id: ElementId): boolean =>
    entered !== undefined && model.elements.get(id)?.groupId === entered;
  const grown = withGroupMates(model, new Set([...selection].filter((id) => !alone(id))));
  return new Set(
    [...grown, ...[...selection].filter(alone)].filter(
      (id) => model.elements.has(id) && !isLocked(model, id),
    ),
  );
};

/** A finished insertion: the tool does not chain from a point and does not repeat. */
const endsTool = (tool: Tool, step: ToolStep): boolean =>
  tool.repeats !== true && step.anchor === undefined && step.textEntry !== true;

export interface Driver {
  readonly context: () => ToolContext;
  readonly apply: (step: ToolStep) => void;
  readonly busy: () => boolean;
  readonly leaveSequence: () => void;
  /** Tells the interface the working state changed without a step. */
  readonly publish: () => void;
}

export const createDriver = (
  setup: SessionSetup,
  store: WorkingStore,
  publish: () => void,
): Driver => {
  const { document } = setup;
  const context = (): ToolContext => ({
    // On a repeated level (pavimento tipo, M5C.8) tools work on the series' source.
    levelId: seriesSource(document.model(), (store.get().place ?? store.get()).levelId),
    model: document.model(),
    plans: setup.plans,
    primitives: (store.get().place ?? store.get()).pickable,
    under: store.get().place === undefined ? undefined : { id: store.get().place?.under },
    selection: store.get().selection,
    toleranceMm: store.get().tolerance,
    additive: store.get().additive,
    defaults: store.get().defaults,
    formatLength: setup.format.length,
  });
  const apply = (step: ToolStep): void => {
    // Keep the step without its command and selection, so re-publishing it never re-runs them.
    const { command, selection, ...kept } = step;
    store.set({ step: kept });
    if (command !== undefined) {
      const layer = store.get().currentLayer;
      const result = document.execute(layer === undefined ? command : onLayer(command, layer));
      if (!result.ok) setup.onCommandError(result.error);
      else if (endsTool(store.get().tool, kept)) store.set({ finished: store.get().finished + 1 });
    }
    if (selection !== undefined) {
      const { group } = store.get().space.blocks;
      store.set({ selection: normalizeSelection(document.model(), selection, group) });
    }
    publish();
  };
  return {
    context,
    apply,
    publish,
    busy: () => {
      const { step } = store.get();
      return step.anchor !== undefined || step.preview.length > 0 || step.textEntry === true;
    },
    leaveSequence: () => {
      store.set({ guides: NO_PREVIEW });
      apply(store.get().tool.finish?.(context()) ?? store.get().tool.start(context()));
    },
  };
};

/** Runs the raw pointer through the snap engine and keeps the guides for the scene. */
export const snapper =
  (store: WorkingStore) =>
  (raw: Vec2, tolerance: number): Vec2 => {
    store.set({ tolerance, cursor: raw });
    // A section, an elevation or a sheet picks nothing: no snap marks where nothing responds.
    // Selecionar takes the raw point while it holds nothing (M10.1).
    const { tool, place } = store.get();
    const { pickable, primitives } = place ?? store.get();
    if (pickable.length === 0 || tool.snaps?.() === false) {
      store.set({ guides: NO_PREVIEW, snapKind: undefined });
      return raw;
    }
    const result = snapPoint(primitives, raw, tolerance, {
      anchor: store.get().step.anchor,
      options: store.get().options,
    });
    const guides = result.guides.length === 0 ? NO_PREVIEW : result.guides;
    store.set({ guides, snapKind: result.kind });
    return result.point;
  };
