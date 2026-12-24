/**
 * The 3D pane (M2.7, M5B.3): the 3D canvas, its bar, the saved views and the sun dial. The
 * Câmera button saves the camera and the settings as a new 3D view (doc 08), which opens,
 * shows in the navigator and leaves a "Vista criada" notice; the notice can still save a
 * picture. Opening a saved 3D view puts its camera and settings back.
 */
import { putView, type Scene3d, type View } from "@grafita/core";
import type { CameraPose } from "@grafita/render3d";
import { useEffect, useMemo, useState, type JSX } from "react";
import { View3dCanvas } from "../canvas/view3d-canvas.tsx";
import { new3dView, sortedViews } from "../editor/bim/saved-views.ts";
import { INITIAL_VIEW3D, type View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { SceneNotice, SceneSwitch } from "../layout/scene-notice.tsx";
import { View3dBar } from "../layout/view3d-bar.tsx";
import type { WorkspaceMode } from "../layout/workspace-controls.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { SunDialContainer } from "./sun-dial-container.tsx";
import { CutPane, cutToggle } from "./cut-pane.tsx";
import { PhotorealCard, usePhotorealJob } from "./photoreal-pane.tsx";
import type { RenderLevel } from "../canvas/use-photoreal.ts";
import type { Bounds } from "@grafita/render3d";
import { INITIAL_WALK, WalkPanel, type WalkSettings } from "../layout/walk-panel.tsx";

export interface View3dPaneProps {
  readonly session: EditorSession;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onRendererError: (message: string) => void;
  readonly onPhoto?: ((png: Uint8Array) => void) | undefined;
  /** A picture asked from the File menu waits; the pane takes it and reports it taken. */
  readonly photoPending?: boolean | undefined;
  readonly onPhotoTaken?: (() => void) | undefined;
}

const settingsOf = (scene: Scene3d): View3dSettings => ({
  projection: scene.projection,
  style: scene.style,
  sun: scene.sun,
  month: scene.month,
  hour: scene.hour,
  cut: scene.cut,
  explode: scene.explode,
});

const hourText = (hour: number): string =>
  `${String(Math.floor(hour)).padStart(2, "0")}:${hour % 1 === 0 ? "00" : "30"}`;

/** The saved 3D view open in the session, if any. */
export const useOpenScene = (session: EditorSession): View | undefined => {
  const target = useEditorValue(session, (s) => s.target, session.state().target);
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  if (target.kind !== "view") return undefined;
  const view = model.views.get(target.id);
  return view?.kind === "3d" ? view : undefined;
};

const useScenes = (session: EditorSession) => {
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  return useMemo(
    () =>
      sortedViews(model)
        .filter((v) => v.kind === "3d")
        .map((v) => ({ id: v.id, name: v.name })),
    [model],
  );
};

/** The settings, the open saved view and the Câmera action that saves a new one. */
const useScene = (session: EditorSession) => {
  const t = useTranslate();
  const [settings, setSettings] = useState<View3dSettings>(INITIAL_VIEW3D);
  const [created, setCreated] = useState<View | undefined>(undefined);
  const open = useOpenScene(session);
  useEffect(() => {
    if (open?.scene !== undefined) setSettings(settingsOf(open.scene));
  }, [open]);
  const save = (pose: CameraPose): void => {
    const view = new3dView(session.document.model(), session.levelId, { ...pose, ...settings }, t);
    if (!session.execute(putView(view))) return;
    session.openView({ kind: "view", id: view.id });
    setCreated(view);
  };
  const change = (patch: Partial<View3dSettings>): void => {
    setSettings((current) => ({ ...current, ...patch }));
  };
  return { settings, change, created, setCreated, open, save };
};

interface NoticeProps {
  readonly scene: ReturnType<typeof useScene>;
  readonly onPicture: () => void;
}

const Notice = ({ scene, onPicture }: NoticeProps): JSX.Element | null => {
  const t = useTranslate();
  const { created, settings } = scene;
  const onClose = (): void => {
    scene.setCreated(undefined);
  };
  if (created === undefined) return null;
  const projection = t(
    settings.projection === "orthographic" ? "view3d.axonometric" : "view3d.perspective",
  );
  return (
    <SceneNotice
      detail={`${hourText(settings.hour)} · ${projection}`}
      name={created.name}
      onClose={onClose}
      onPicture={onPicture}
    />
  );
};

/** The live view and the saved ones; a pick opens it (the level plan for the live view). */
const Switch = (props: {
  readonly session: EditorSession;
  readonly current: string | undefined;
}) => {
  const scenes = useScenes(props.session);
  return (
    <SceneSwitch
      current={props.current}
      onPick={(id) => {
        props.session.openView(
          id === undefined ? { kind: "level" } : { kind: "view", id: id as View["id"] },
        );
      }}
      scenes={scenes}
    />
  );
};

const usePendingPhoto = (
  pending: boolean | undefined,
  onTaken: (() => void) | undefined,
  take: (next: (n: number) => number) => void,
): void => {
  useEffect(() => {
    if (pending !== true) return;
    onTaken?.();
    take((n) => n + 1);
  }, [pending, onTaken, take]);
};

interface BarProps {
  readonly scene: ReturnType<typeof useScene>;
  readonly bounds: Bounds | undefined;
  readonly mode: WorkspaceMode;
  readonly onMode: (mode: WorkspaceMode) => void;
  readonly onCapture: () => void;
  readonly sunOpen: boolean;
  readonly onSun: (open: boolean) => void;
  readonly onRender: (level: RenderLevel) => void;
  readonly walk: Walk;
}

const Bar = ({
  scene,
  bounds,
  mode,
  onMode,
  onCapture,
  sunOpen,
  onSun,
  onRender,
  walk,
}: BarProps) => (
  <View3dBar
    onWalk={() => {
      walk.change({ mode: walk.settings.mode === "walk" ? "orbit" : "walk" });
    }}
    walking={walk.settings.mode === "walk"}
    full={mode === "3d"}
    onChange={scene.change}
    onClose={() => {
      onMode("plan");
    }}
    onCut={() => {
      scene.change({ cut: cutToggle(scene.settings, bounds) });
    }}
    onExpand={() => {
      onMode(mode === "3d" ? "split" : "3d");
    }}
    onPhoto={onCapture}
    onRender={onRender}
    onSun={onSun}
    settings={scene.settings}
    sunOpen={sunOpen}
  />
);

/** Orbit or walk (M7.2); walking looks through a perspective camera. */
const useWalk = (scene: ReturnType<typeof useScene>) => {
  const [settings, setSettings] = useState<WalkSettings>(INITIAL_WALK);
  const change = (patch: Partial<WalkSettings>): void => {
    setSettings((current) => ({ ...current, ...patch }));
    if (patch.mode === "walk" && scene.settings.projection !== "perspective")
      scene.change({ projection: "perspective" });
  };
  const setMode = (mode: WalkSettings["mode"]): void => {
    change({ mode });
  };
  return { settings, change, setMode };
};
type Walk = ReturnType<typeof useWalk>;

interface OverlayProps {
  readonly session: EditorSession;
  readonly scene: ReturnType<typeof useScene>;
  readonly walk: Walk;
  readonly bounds: Bounds | undefined;
  readonly sunOpen: boolean;
}

/** The cards over the 3D view: walk, cut, saved views and the sun dial. */
const Overlays = ({ session, scene, walk, bounds, sunOpen }: OverlayProps): JSX.Element => (
  <>
    {walk.settings.mode === "walk" ? (
      <WalkPanel onChange={walk.change} walk={walk.settings} />
    ) : null}
    <CutPane {...{ bounds, session }} onChange={scene.change} settings={scene.settings} />
    <Switch current={scene.open?.id} session={session} />
    {sunOpen ? (
      <SunDialContainer onChange={scene.change} session={session} settings={scene.settings} />
    ) : null}
  </>
);

export const View3dPane = (props: View3dPaneProps): JSX.Element => {
  const { session, mode, onMode } = props;
  const [photo, setPhoto] = useState(0);
  usePendingPhoto(props.photoPending, props.onPhotoTaken, setPhoto);
  const [capture, setCapture] = useState(0);
  const [sunOpen, setSunOpen] = useState(false);
  const scene = useScene(session);
  const walk = useWalk(scene);
  const [bounds, setBounds] = useState<Bounds | undefined>(undefined);
  const photoreal = usePhotorealJob(props.onPhoto);
  return (
    <div className="app-workspace-pane">
      <View3dCanvas
        capture={capture}
        onCapture={scene.save}
        onPhoto={props.onPhoto}
        onRendererError={props.onRendererError}
        photo={photo}
        pose={scene.open?.scene}
        onBounds={setBounds}
        photoreal={photoreal.job}
        session={session}
        settings={scene.settings}
        walk={walk.settings}
        onWalkMode={walk.setMode}
      />
      <Overlays {...{ session, scene, walk, bounds, sunOpen }} />
      <Bar
        bounds={bounds}
        mode={mode}
        onCapture={() => {
          setCapture((n) => n + 1);
        }}
        onMode={onMode}
        onRender={photoreal.start}
        onSun={setSunOpen}
        scene={scene}
        sunOpen={sunOpen}
        walk={walk}
      />
      <PhotorealCard photoreal={photoreal} />
      <Notice
        scene={scene}
        onPicture={() => {
          setPhoto((n) => n + 1);
        }}
      />
    </div>
  );
};
