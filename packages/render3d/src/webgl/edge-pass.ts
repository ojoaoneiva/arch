/// <reference lib="dom" />
/**
 * The edge pass (M5C.4), see edge-shaders.ts for what it draws. Each frame renders the scene
 * twice into textures, first in colour and then as surfaces (normal, material, depth), and a
 * last full-screen triangle mixes the two onto the canvas. Glass is left out of the surface
 * pass, so a window shows its frame's edges and not the pane's.
 */
import {
  Color,
  BufferAttribute,
  BufferGeometry,
  FloatType,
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
import { EDGE_COLOR } from "../scene/styles.ts";
import { CAP_STENCIL } from "./cut-caps.ts";
import {
  COMPOSITE_FRAGMENT,
  COMPOSITE_VERTEX,
  GBUFFER_FRAGMENT,
  GBUFFER_VERTEX,
} from "./edge-shaders.ts";

/** A relative jump in depth (1 %) that draws an outline in perspective. */
const PERSPECTIVE_STEP = 0.01;
/** The same in the axonometric view, in millimetres. */
const ORTHO_STEP = 30;

export interface EdgeLook {
  readonly color: number;
  /** 0 to 1: how far an edge pixel goes from the face colour to the edge colour. */
  readonly strength: number;
}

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
}

const createTargets = (): Targets => ({
  color: new WebGLRenderTarget(1, 1, { samples: 4, stencilBuffer: true }),
  surface: new WebGLRenderTarget(1, 1, {
    type: FloatType,
    stencilBuffer: true,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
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

const compositeUniforms = (targets: Targets) => ({
  tColor: { value: targets.color.texture },
  tSurface: { value: targets.surface.texture },
  uTexel: { value: new Vector2(1, 1) },
  uPerspective: { value: 1 },
  uDepthStep: { value: PERSPECTIVE_STEP },
  uEdge: { value: new Color(EDGE_COLOR) },
  uStrength: { value: 0.92 },
});

type CompositeUniforms = ReturnType<typeof compositeUniforms>;

const compositeMaterial = (uniforms: CompositeUniforms): ShaderMaterial =>
  new ShaderMaterial({
    vertexShader: COMPOSITE_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms,
  });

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

type Swap = { readonly mesh: Mesh; readonly material: Material | Material[] };

/** Puts the surface materials on the meshes (glass and edge lines hidden, the stencil copies
 * of the cut kept); returns the undo. */
const swapIn = (groups: readonly Group[], materials: SurfaceMaterials): (() => void) => {
  const swaps: Swap[] = [];
  const hidden: { visible: boolean }[] = [];
  for (const child of groups.flatMap((g) => g.children)) {
    if (!child.visible || child.userData["keep"] === true) continue;
    const id = child.userData["surfaceId"] as number | undefined;
    if (!(child instanceof Mesh) || id === undefined) {
      hidden.push(child);
      continue;
    }
    const mesh = child as Mesh;
    const push = (mesh.userData["push"] as number | undefined) ?? 0;
    swaps.push({ mesh, material: mesh.material });
    mesh.material = materials.get(id, push, mesh.userData["cap"] === true);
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
  const uniforms = compositeUniforms(targets);
  const composite = compositeMaterial(uniforms);
  const screen = new Scene();
  screen.add(Object.assign(new Mesh(screenTriangle(), composite), { frustumCulled: false }));
  const screenCamera = new OrthographicCamera();
  const materials = surfaceMaterials();
  return {
    render: (groups, camera, edges, planes) => {
      materials.clip(planes);
      uniforms.uEdge.value.setHex(edges.color);
      uniforms.uStrength.value = edges.strength;
      renderer.setRenderTarget(targets.color);
      renderer.clear();
      renderer.render(scene, camera);
      const undo = swapIn(groups, materials);
      renderSurfaces(renderer, scene, camera, targets.surface);
      undo();
      const perspective = camera instanceof OrthographicCamera ? 0 : 1;
      uniforms.uPerspective.value = perspective;
      uniforms.uDepthStep.value = perspective === 1 ? PERSPECTIVE_STEP : ORTHO_STEP;
      renderer.setRenderTarget(null);
      renderer.render(screen, screenCamera);
    },
    resize: (width, height) => {
      targets.color.setSize(width, height);
      targets.surface.setSize(width, height);
      uniforms.uTexel.value.set(1 / width, 1 / height);
    },
    dispose: () => {
      targets.color.dispose();
      targets.surface.dispose();
      composite.dispose();
      for (const m of materials.all()) m.dispose();
      screen.traverse((o) => {
        if (o instanceof Mesh) (o.geometry as BufferGeometry).dispose();
      });
    },
  };
};
