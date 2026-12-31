/**
 * The chrome around the 3D canvas (M7.2, M7.5, M7.6): the bar wired to the pane's state, the
 * walk settings, and the cards over the view (walk, environment, cut, sun dial). Split from
 * view3d-pane.tsx, which keeps the canvas, the saved views and the notices.
 */
import type { Level, LevelId, View } from "@grafita/core";
import { useMemo, useState, type JSX } from "react";
import type { Bounds, Quality } from "@grafita/render3d";
import type { RenderLevel } from "../canvas/use-photoreal.ts";
import { inkCommand, inkFields } from "../editor/bim/ink-fields.ts";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { EnvironmentPanel } from "../layout/environment-panel.tsx";
import { View3dBar } from "../layout/view3d-bar.tsx";
import { INITIAL_WALK, WalkPanel, type WalkSettings } from "../layout/walk-panel.tsx";
import type { WorkspaceMode } from "../layout/workspace-controls.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { CutPane, cutToggle } from "./cut-pane.tsx";
import { SunDialContainer } from "./sun-dial-container.tsx";

export interface SceneState {
  readonly settings: View3dSettings;
  readonly change: (patch: Partial<View3dSettings>) => void;
}

export interface Walk {
  readonly settings: WalkSettings;
  readonly change: (patch: Partial<WalkSettings>) => void;
  readonly setMode: (mode: WalkSettings["mode"]) => void;
}

/** Orbit or walk (M7.2); walking looks through a perspective camera. */
export const useWalk = (scene: SceneState): Walk => {
  const [settings, setSettings] = useState<WalkSettings>(INITIAL_WALK);
  const change = (patch: Partial<WalkSettings>): void => {
    setSettings((current) => ({ ...current, ...patch }));
    const { projection, lens } = scene.settings;
    if (patch.mode === "walk" && (projection !== "perspective" || lens !== undefined))
      scene.change({ projection: "perspective", lens: undefined });
  };
  const setMode = (mode: WalkSettings["mode"]): void => {
    change({ mode });
  };
  return { settings, change, setMode };
};

type Setter<T> = React.Dispatch<React.SetStateAction<T>>;

export interface Cards {
  readonly sun: boolean;
  readonly setSun: Setter<boolean>;
  readonly environment: boolean;
  readonly setEnvironment: Setter<boolean>;
  readonly quality: Quality;
  readonly setQuality: Setter<Quality>;
}

/** Which cards are open, and the live view's quality (the machine's, not the view's). */
export const useCards = (): Cards => {
  const [sun, setSun] = useState(false);
  const [environment, setEnvironment] = useState(false);
  const [quality, setQuality] = useState<Quality>("auto");
  return { sun, setSun, environment, setEnvironment, quality, setQuality };
};

interface BarProps {
  readonly scene: SceneState;
  readonly bounds: Bounds | undefined;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onCapture: () => void;
  readonly onRender: (level: RenderLevel) => void;
  readonly walk: Walk;
  readonly cards: Cards;
  readonly session: EditorSession;
  readonly onIsolate: (level: LevelId | undefined) => void;
  readonly onMaquette: (on: boolean) => void;
  /** The saved 3D view that is open, which may have a colour of its own. */
  readonly open: View | undefined;
}

/** The project's levels, bottom up, for the Isolado list. */
const useLevels = (session: EditorSession): readonly Level[] => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  return useMemo(
    () => [...model.levels.values()].sort((a, b) => a.elevation - b.elevation),
    [model],
  );
};

/** The colour of Monocromático: of the open view when it has one, else of the project. */
const useInk = (session: EditorSession, open: View | undefined) => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  return {
    ink: inkFields(model, open),
    onInk: (key: string, value: string): void => {
      const command = inkCommand(session.document.model(), open, key, value);
      if (command !== undefined) session.execute(command);
    },
  };
};

export const Bar = ({
  session,
  open,
  onIsolate,
  onMaquette,
  scene,
  bounds,
  mode,
  onMode,
  onCapture,
  onRender,
  walk,
  cards,
}: BarProps): JSX.Element => (
  <View3dBar
    currentLevel={session.levelId}
    levels={useLevels(session)}
    onIsolate={onIsolate}
    onMaquette={onMaquette}
    {...useInk(session, open)}
    environmentOpen={cards.environment}
    full={mode === "3d"}
    onChange={scene.change}
    onClose={() => {
      onMode("plan");
    }}
    onCut={() => {
      scene.change({ cut: cutToggle(scene.settings, bounds) });
    }}
    onEnvironment={cards.setEnvironment}
    onExpand={() => {
      onMode(mode === "3d" ? "split" : "3d");
    }}
    onPhoto={onCapture}
    onRender={onRender}
    onSun={cards.setSun}
    onWalk={() => {
      walk.change({ mode: walk.settings.mode === "walk" ? "orbit" : "walk" });
    }}
    settings={scene.settings}
    sunOpen={cards.sun}
    walking={walk.settings.mode === "walk"}
  />
);

interface OverlayProps {
  readonly session: EditorSession;
  readonly scene: SceneState;
  readonly walk: Walk;
  readonly bounds: Bounds | undefined;
  readonly cards: Cards;
}

/** The cards over the 3D view: walk, environment, cut and the sun dial. */
export const Overlays = ({ session, scene, walk, bounds, cards }: OverlayProps): JSX.Element => (
  <>
    {walk.settings.mode === "walk" ? (
      <WalkPanel onChange={walk.change} walk={walk.settings} />
    ) : null}
    {cards.environment ? (
      <EnvironmentPanel
        onChange={scene.change}
        onQuality={cards.setQuality}
        quality={cards.quality}
        settings={scene.settings}
      />
    ) : null}
    <CutPane {...{ bounds, session }} onChange={scene.change} settings={scene.settings} />
    {cards.sun ? (
      <SunDialContainer onChange={scene.change} session={session} settings={scene.settings} />
    ) : null}
  </>
);
