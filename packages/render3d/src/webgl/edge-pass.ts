/// <reference lib="dom" />
/**
 * The edge pass (M5C.4, M10.21), see edge-shaders.ts for what it draws. Each frame renders the
 * scene twice into textures, first in colour and then as surfaces (normal, material, depth). A
 * full-screen triangle finds the lines and sorts them in classes, and a last one lays them,
 * smoothed, over the colour. Glass is left out of the surface pass, so a window shows its
 * frame's edges and not the pane's.
 */
import {
  Color,
  BufferAttribute,
  BufferGeometry,
  FloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Group,
  type Material,
  type Plane,
  type WebGLRenderer,
} from "three";
import type { EdgeClass, EdgeLook } from "../scene/styles.ts";
import { SELECTED_ID, SELECTION_COLOR } from "../scene/selection-look.ts";
import { CAP_STENCIL } from "./cut-caps.ts";
import {
  COMPOSITE_FRAGMENT,
  COMPOSITE_VERTEX,
  GBUFFER_FRAGMENT,
  GBUFFER_VERTEX,
  LINES_FRAGMENT,
} from "./edge-shaders.ts";

/** A relative jump in depth (1 %) that draws an outline in perspective. */
const PERSPECTIVE_STEP = 0.01;
/** The same in the axonometric view, in millimetres. */
const ORTHO_STEP = 30;

/** How much a relative line fades in a crowd (M10.21). */
const RELATIVE_FADE = 0.85;

export interface EdgePass {
  /** Draws the groups (the solids and the cut faces), cut by the planes when any. */
  readonly render: (
    groups: readonly Group[],
    camera: Camera,
    edges: EdgeLook,
    planes: readonly Plane[] | null,
  ) => void;
  readonly resize: (width: number, height: number) => void;
  readonly dispose: () => void;
}

interface Targets {
  readonly color: WebGLRenderTarget;
  readonly surface: WebGLRenderTarget;
  /** One class of line per channel, and the occlusion; its mip levels tell how crowded it is. */
  readonly lines: WebGLRenderTarget;
}

const createTargets = (): Targets => ({
  color: new WebGLRenderTarget(1, 1, { samples: 4, stencilBuffer: true }),
  surface: new WebGLRenderTarget(1, 1, {
    type: FloatType,
    stencilBuffer: true,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  }),
  lines: new WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  }),
});

/** One triangle that covers the screen, in clip space. */
const screenTriangle = (): BufferGeometry => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  return geometry;
};

const classUniform = () => ({ value: { color: new Color(), strength: 0, relative: 0, fade: 0 } });

const screenUniforms = (targets: Targets) => ({
  tColor: { value: targets.color.texture },
  tSurface: { value: targets.surface.texture },
  tLines: { value: targets.lines.texture },
  uTexel: { value: new Vector2(1, 1) },
  uPerspective: { value: 1 },
  uDepthStep: { value: PERSPECTIVE_STEP },
  /** Pixels one millimetre takes at 1 mm (perspective) or anywhere (axonometric). */
  uScale: { value: 1 },
  /** Device pixels per CSS pixel, for the outline's width. */
  uRatio: { value: 1 },
  uWide: { value: 0 },
  uOcclusion: { value: 0 },
  uGrain: { value: 0 },
  uFigures: { value: 0 },
  uContour: classUniform(),
  uJump: classUniform(),
  uCrease: classUniform(),
  uAccent: { value: new Color(SELECTION_COLOR) },
  uSelected: { value: SELECTED_ID },
});

type ScreenUniforms = ReturnType<typeof screenUniforms>;

const setClass = (uniform: ReturnType<typeof classUniform>, line: EdgeClass): void => {
  uniform.value.color.setHex(line.color);
  Object.assign(uniform.value, {
    strength: line.strength,
    relative: line.relative === true ? 1 : 0,
    fade: line.fade ?? (line.relative === true ? RELATIVE_FADE : 0),
  });
};

const setNumber = (uniform: { value: number }, value: number): void => {
  Object.assign(uniform, { value });
};

const setLook = (uniforms: ScreenUniforms, look: EdgeLook): void => {
  setClass(uniforms.uContour, look.contour);
  setClass(uniforms.uJump, look.jump);
  setClass(uniforms.uCrease, look.crease);
  setNumber(uniforms.uWide, look.wide === true ? 1 : 0);
  setNumber(uniforms.uOcclusion, look.occlusion ?? 0);
  setNumber(uniforms.uGrain, look.grain ?? 0);
  setNumber(uniforms.uFigures, look.figures === true ? 1 : 0);
};

const setCamera = (uniforms: ScreenUniforms, camera: Camera, height: number): void => {
  const perspective = camera instanceof OrthographicCamera ? 0 : 1;
  setNumber(uniforms.uPerspective, perspective);
  setNumber(uniforms.uDepthStep, perspective === 1 ? PERSPECTIVE_STEP : ORTHO_STEP);
  setNumber(uniforms.uScale, (camera.projectionMatrix.elements[5] * height) / 2);
};

interface ScreenStep {
  readonly scene: Scene;
  readonly dispose: () => void;
}

/** A full-screen triangle drawn with `fragmentShader`. */
const screenStep = (fragmentShader: string, uniforms: ScreenUniforms): ScreenStep => {
  const material = new ShaderMaterial({
    vertexShader: COMPOSITE_VERTEX,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    uniforms,
  });
  const geometry = screenTriangle();
  const scene = new Scene();
  scene.add(Object.assign(new Mesh(geometry, material), { frustumCulled: false }));
  const dispose = (): void => {
    geometry.dispose();
    material.dispose();
  };
  return { scene, dispose };
};

interface SurfaceMaterials {
  /** The material for a surface id and depth push; a cap takes the cut square's stencil. */
  readonly get: (id: number, push: number, cap: boolean) => ShaderMaterial;
  /** Cuts every material but the caps by the planes (M5C.6). */
  readonly clip: (planes: readonly Plane[] | null) => void;
  readonly all: () => Iterable<ShaderMaterial>;
}

/** Surface materials, one per material id and depth push (kept so faces win as in colour). */
const surfaceMaterials = (): SurfaceMaterials => {
  const cache = new Map<string, ShaderMaterial>();
  let planes: Plane[] | null = null;
  const get = (id: number, push: number, cap: boolean): ShaderMaterial => {
    const key = `${String(id)}:${String(push)}:${String(cap)}`;
    const found = cache.get(key);
    if (found !== undefined) return found;
    const made = new ShaderMaterial({
      vertexShader: GBUFFER_VERTEX,
      fragmentShader: GBUFFER_FRAGMENT,
      uniforms: { uId: { value: id } },
      clipping: true,
      clippingPlanes: cap ? null : planes,
      polygonOffset: push > 0,
      polygonOffsetFactor: push,
      polygonOffsetUnits: push,
      ...(cap ? CAP_STENCIL : {}),
    });
    cache.set(key, made);
    return made;
  };
  const clip = (next: readonly Plane[] | null): void => {
    planes = next === null ? null : [...next];
    for (const [key, material] of cache)
      if (!key.endsWith(":true")) Object.assign(material, { clippingPlanes: planes });
  };
  return { get, clip, all: () => cache.values() };
};

const surfaceOf = ({ userData }: Mesh, materials: SurfaceMaterials): ShaderMaterial => {
  const {
    surfaceId = 0,
    push = 0,
    cap,
  } = userData as Readonly<Record<string, number>> & {
    readonly cap?: boolean;
  };
  return materials.get(surfaceId, push, cap === true);
};

type Swap = { readonly mesh: Mesh; readonly material: Material | Material[] };

/** Puts the surface materials on the meshes (glass and edge lines hidden, the stencil copies
 * of the cut kept); returns the undo. */
const swapIn = (groups: readonly Group[], materials: SurfaceMaterials): (() => void) => {
  const swaps: Swap[] = [];
  const hidden: { visible: boolean }[] = [];
  for (const child of groups.flatMap((g) => g.children)) {
    if (!child.visible || child.userData["keep"] === true) continue;
    const id = child.userData["surfaceId"] as number | undefined;
    // A flat figure turns itself to the camera: it brings its own surface material (M10.26).
    const own = child.userData["surfaceMaterial"] as ShaderMaterial | undefined;
    if (!(child instanceof Mesh) || (id === undefined && own === undefined)) {
      hidden.push(child);
      continue;
    }
    const mesh = child as Mesh;
    swaps.push({ mesh, material: mesh.material });
    mesh.material = own ?? surfaceOf(mesh, materials);
  }
  for (const h of hidden) h.visible = false;
  return () => {
    for (const s of swaps) s.mesh.material = s.material;
    for (const h of hidden) h.visible = true;
  };
};

const renderSurfaces = (
  renderer: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  target: WebGLRenderTarget,
): void => {
  const clear = renderer.getClearColor(new Color());
  const alpha = renderer.getClearAlpha();
  const background = scene.background;
  Object.assign(scene, { background: null });
  const shadows = renderer.shadowMap.autoUpdate;
  renderer.setClearColor(0x000000, 0);
  Object.assign(renderer.shadowMap, { autoUpdate: false });
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  Object.assign(renderer.shadowMap, { autoUpdate: shadows });
  renderer.setClearColor(clear, alpha);
  Object.assign(scene, { background });
};

export const createEdgePass = (renderer: WebGLRenderer, scene: Scene): EdgePass => {
  const targets = createTargets();
  const uniforms = screenUniforms(targets);
  const lines = screenStep(LINES_FRAGMENT, uniforms);
  const composite = screenStep(COMPOSITE_FRAGMENT, uniforms);
  const screenCamera = new OrthographicCamera();
  const materials = surfaceMaterials();
  return {
    render: (groups, camera, edges, planes) => {
      materials.clip(planes);
      setLook(uniforms, edges);
      setCamera(uniforms, camera, targets.color.height);
      uniforms.uRatio.value = Math.max(1, Math.round(renderer.getPixelRatio()));
      renderer.setRenderTarget(targets.color);
      renderer.clear();
      renderer.render(scene, camera);
      const undo = swapIn(groups, materials);
      renderSurfaces(renderer, scene, camera, targets.surface);
      undo();
      renderer.setRenderTarget(targets.lines);
      renderer.render(lines.scene, screenCamera);
      renderer.setRenderTarget(null);
      renderer.render(composite.scene, screenCamera);
    },
    resize: (width, height) => {
      for (const target of Object.values(targets) as WebGLRenderTarget[])
        target.setSize(width, height);
      uniforms.uTexel.value.set(1 / width, 1 / height);
    },
    dispose: () => {
      for (const target of Object.values(targets) as WebGLRenderTarget[]) target.dispose();
      lines.dispose();
      composite.dispose();
      for (const m of materials.all()) m.dispose();
    },
  };
};
