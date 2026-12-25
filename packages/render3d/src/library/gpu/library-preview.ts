/// <reference lib="dom" />
/**
 * The library's preview (M8): the chosen material on a sphere, a model or a grown tree under a
 * soft studio light, turning slowly; dragging turns it by hand. The same stage draws the
 * thumbnails the catalog has none for (the generated plants, glass, the trees grown at run
 * time): one picture each, kept for the session.
 *
 * The sphere's texture coordinates are stretched to metres, like a building's surfaces, so a
 * material shows at its real size (a 60 cm tile is 60 cm on a 1 m ball).
 */
import {
  Box3,
  DirectionalLight,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Sphere,
  Vector3,
} from "three";
import { ACESFilmicToneMapping, PMREMGenerator, WebGPURenderer } from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { materialEntry, speciesEntry } from "@grafita/content";
import { vec3, type VegetationSpecies } from "@grafita/core";
import type { LibraryPlacement } from "@grafita/views";
import { growTrees } from "../../realistic/gpu/realistic-trees.ts";
import { libraryMaterials } from "./library-materials.ts";
import { modelSet } from "./model-set.ts";

export type PreviewTarget =
  | { readonly kind: "material"; readonly id: string }
  | { readonly kind: "model"; readonly model: string; readonly variant: number }
  | { readonly kind: "species"; readonly id: string };

export interface LibraryPreview {
  /** Shows the target; resolves when its files have loaded. */
  readonly show: (target: PreviewTarget) => Promise<void>;
  /** The current picture as a WebP data URL (thumbnails). */
  readonly snapshot: () => string;
  readonly resize: (width: number, height: number) => void;
  readonly dispose: () => void;
}

const BALL = 0.5;

/** A 1 m ball whose texture coordinates run in metres around and up it. */
const ball = (): SphereGeometry => {
  const geometry = new SphereGeometry(BALL, 64, 32);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i += 1)
    uv.setXY(i, uv.getX(i) * 2 * Math.PI * BALL, uv.getY(i) * Math.PI * BALL);
  geometry.translate(0, BALL, 0);
  return geometry;
};

const placement = (model: string, variant: number): LibraryPlacement => ({
  source: "preview" as LibraryPlacement["source"],
  model,
  variant,
  base: vec3(0, 0, 0),
  rotation: Math.PI / 6,
  mirrored: false,
  scale: 1,
  seed: 0,
});

interface Shown {
  readonly root: Object3D;
  readonly dispose: () => void;
}

const showMaterial = async (id: string): Promise<Shown> => {
  const entry = materialEntry(id);
  const materials = libraryMaterials();
  const mesh = new Mesh(ball());
  if (entry !== undefined) mesh.material = materials.of(entry);
  await materials.ready();
  return {
    root: mesh,
    dispose: () => {
      mesh.geometry.dispose();
      materials.dispose();
    },
  };
};

const showModel = async (model: string, variant: number, signal: AbortSignal): Promise<Shown> => {
  const set = modelSet([placement(model, variant)], {
    imported: () => undefined,
    eye: [0, 1, 3],
    bias: 100,
    signal,
  });
  await set.ready;
  return set;
};

const showSpecies = async (id: string, signal: AbortSignal): Promise<Shown> => {
  const species = (speciesEntry(id)?.species ?? "oak") as VegetationSpecies;
  const trees = await growTrees(
    [{ base: vec3(0, 0, 0), rotation: 0, species, height: 6000, canopy: 5000, seed: 1 }],
    signal,
    "live",
  );
  return trees;
};

/** Frames the camera on what is shown, three-quarters from above. */
const frame = (camera: PerspectiveCamera, controls: OrbitControls, root: Object3D): void => {
  const sphere = new Box3().setFromObject(root).getBoundingSphere(new Sphere());
  const radius = Math.max(sphere.radius, 0.1);
  const distance = radius / Math.sin((camera.fov * Math.PI) / 360);
  controls.target.copy(sphere.center);
  camera.position
    .copy(sphere.center)
    .add(new Vector3(0.55, 0.45, 1).normalize().multiplyScalar(distance));
  Object.assign(camera, { near: distance / 100, far: distance * 10 });
  camera.updateProjectionMatrix();
  controls.update();
};

const showTarget = (target: PreviewTarget, signal: AbortSignal): Promise<Shown> => {
  if (target.kind === "material") return showMaterial(target.id);
  if (target.kind === "model") return showModel(target.model, target.variant, signal);
  return showSpecies(target.id, signal);
};

interface Stage {
  readonly renderer: WebGPURenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly started: Promise<void>;
}

/** A studio: soft room light for reflections, a sun for shading, turning slowly. */
const stageOf = (canvas: HTMLCanvasElement): Stage => {
  const renderer = new WebGPURenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { autoRotate: true, autoRotateSpeed: 1.2, enablePan: false });
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const started = renderer.init().then(() => {
    const generator = new PMREMGenerator(renderer);
    scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    generator.dispose();
    void renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });
  });
  return { renderer, scene, camera, controls, started };
};

export const createLibraryPreview = (canvas: HTMLCanvasElement): LibraryPreview => {
  const { renderer, scene, camera, controls, started } = stageOf(canvas);
  let shown: Shown | undefined;
  let abort = new AbortController();
  return {
    show: async (target) => {
      abort.abort();
      abort = new AbortController();
      const signal = abort.signal;
      await started;
      const next = await showTarget(target, signal);
      if (signal.aborted) {
        next.dispose();
        return;
      }
      if (shown !== undefined) scene.remove(shown.root);
      shown?.dispose();
      shown = next;
      scene.add(next.root);
      frame(camera, controls, next.root);
      await renderer.compileAsync(scene, camera);
    },
    snapshot: () => {
      renderer.render(scene, camera);
      return canvas.toDataURL("image/webp", 0.8);
    },
    resize: (width, height) => {
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    },
    dispose: () => {
      abort.abort();
      shown?.dispose();
      controls.dispose();
      scene.environment?.dispose();
      void renderer.setAnimationLoop(null);
      void Promise.resolve(renderer.dispose());
    },
  };
};
