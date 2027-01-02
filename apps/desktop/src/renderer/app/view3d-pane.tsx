/**
 * The 3D pane (M2.7, M5B.3): the 3D canvas, its bar, the saved views and the sun dial. The
 * Câmera button saves the camera and the settings as a new 3D view (doc 08), which opens,
 * shows in the navigator and leaves a "Vista criada" notice; the notice can still save a
 * picture. Opening a saved 3D view puts its camera and settings back.
 */
import { putView, type LevelId, type Scene3d, type View } from "@grafita/core";
import type { CameraPose } from "@grafita/render3d";
import { useCallback, useEffect, useMemo, useState, type JSX } from "react";
import { View3dCanvas, type AskedLook } from "../canvas/view3d-canvas.tsx";
import { new3dView, sortedViews } from "../editor/bim/saved-views.ts";
import {
  MAQUETTE_LENS,
  maquetteKind,
  shownStyle,
  type View3dSettings,
} from "../editor/bim/view3d-options.ts";
import { concealedAt } from "../editor/conceal-place.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { SceneNotice, SceneSwitch } from "../layout/scene-notice.tsx";
import type { WorkspaceMode } from "../layout/workspace-controls.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { PhotorealCard, usePhotorealJob } from "./photoreal-pane.tsx";
import type { Bounds } from "@grafita/render3d";
import { RevealContainer } from "./conceal-containers.tsx";
import { BlockBannerContainer } from "./block-banner-container.tsx";
import { Bar, Overlays, useCards, useWalk } from "./view3d-chrome.tsx";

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
  style: shownStyle(scene.style),
  sun: scene.sun,
  month: scene.month,
  hour: scene.hour,
  cut: scene.cut,
  explode: scene.explode,
  links: scene.links,
  level: scene.level,
  weather: scene.weather,
  wind: scene.wind,
  exposure: scene.exposure,
  lamps: scene.lamps,
  stillWater: scene.stillWater,
  lens: scene.lens,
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
  const { settings } = useEditorValue(session, (s) => s.view3d, session.state().view3d);
  const [created, setCreated] = useState<View | undefined>(undefined);
  const open = useOpenScene(session);
  const scene = open?.scene;
  useEffect(() => {
    // Hiding an element changes the view, not its scene: what was set since stays.
    if (scene !== undefined) session.setScene({ settings: settingsOf(scene) });
  }, [session, scene]);
  useEffect(() => {
    session.setScene({ shown: true });
    return () => {
      session.setScene({ shown: false, cutSelected: false });
    };
  }, [session]);
  const save = (pose: CameraPose): void => {
    const model = session.document.model();
    // The new view hides what this one hides, so it opens as it was seen.
    const hidden = concealedAt(model, session.state().target, "scene");
    const made = new3dView(model, session.levelId, { ...pose, ...settings }, t);
    const view = hidden.length === 0 ? made : { ...made, concealed: hidden };
    if (!session.execute(putView(view))) return;
    session.openView({ kind: "view", id: view.id });
    setCreated(view);
  };
  const change = (patch: Partial<View3dSettings>): void => {
    // The long lens belongs to the maquettes and leaves with them (M10.16).
    const { style } = patch;
    const lens =
      style !== undefined && maquetteKind(style) === undefined ? { lens: undefined } : {};
    session.setSceneSettings({ ...patch, ...lens });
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

/**
 * Pavimento isolado (M10.20): one level alone, in an axonometric framed around it. Asked from
 * the Pavimentos menu or from the navigator; undefined shows every level again.
 */
const useIsolated = (session: EditorSession, change: ReturnType<typeof useScene>["change"]) => {
  const [look, setLook] = useState<AskedLook | undefined>(undefined);
  const isolate = (level: LevelId | undefined): void => {
    if (level === undefined) {
      change({ level });
      return;
    }
    change({ level, explode: undefined, projection: "orthographic" });
    setLook({ from: "iso" });
  };
  const asked = useEditorValue(session, (s) => s.space.asked, undefined);
  useEffect(() => {
    if (asked === undefined) return;
    isolate(asked);
    session.space.isolate(undefined);
  }, [asked, session]);
  /** "Câmera de maquete" (M10.16): a long lens from above, and back to the usual one. */
  const maquette = (on: boolean): void => {
    change(on ? { lens: MAQUETTE_LENS, projection: "perspective" } : { lens: undefined });
    setLook({ from: on ? "maquette" : "iso" });
  };
  return { look, isolate, maquette };
};

/** One number that goes up asks for something once (a photo, the camera). */
const useRequest = () => {
  const [count, setCount] = useState(0);
  const ask = (): void => {
    setCount((n) => n + 1);
  };
  return { count, setCount, ask };
};

const usePhoto = ({ photoPending, onPhotoTaken }: View3dPaneProps) => {
  const photo = useRequest();
  usePendingPhoto(photoPending, onPhotoTaken, photo.setCount);
  return photo;
};

/** The model's extent, which Properties needs to place the cut plane (M11.3). */
const useBounds = (session: EditorSession) =>
  useCallback(
    (bounds: Bounds | undefined): void => {
      session.setScene({ bounds });
    },
    [session],
  );

export const View3dPane = (props: View3dPaneProps): JSX.Element => {
  const { session, mode, onMode } = props;
  const photo = usePhoto(props);
  const capture = useRequest();
  const cards = useCards();
  const scene = useScene(session);
  const walk = useWalk(scene);
  const { look, isolate, maquette } = useIsolated(session, scene.change);
  const onBounds = useBounds(session);
  const photoreal = usePhotorealJob(props.onPhoto);
  return (
    <div className="app-workspace-pane">
      <View3dCanvas
        {...{ session, look }}
        capture={capture.count}
        photo={photo.count}
        onCapture={scene.save}
        onPhoto={props.onPhoto}
        onRendererError={props.onRendererError}
        pose={scene.open?.scene}
        onBounds={onBounds}
        photoreal={photoreal.job}
        settings={scene.settings}
        view={scene.open}
        walk={walk.settings}
        onWalkMode={walk.setMode}
        quality={cards.quality}
      />
      <BlockBannerContainer isolated={scene.settings.level !== undefined} session={session} />
      <Overlays {...{ session, scene, walk, cards }} />
      <RevealContainer pane="scene" session={session} />
      <Switch current={scene.open?.id} session={session} />
      <Bar
        cards={cards}
        session={session}
        onIsolate={isolate}
        onMaquette={maquette}
        open={scene.open}
        mode={mode}
        onCapture={capture.ask}
        onMode={onMode}
        onRender={photoreal.start}
        scene={scene}
        walk={walk}
      />
      <PhotorealCard photoreal={photoreal} />
      <Notice onPicture={photo.ask} scene={scene} />
    </div>
  );
};
