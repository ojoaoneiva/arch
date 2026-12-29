/// <reference lib="dom" />
/**
 * The tones of a Brutalista section or elevation (M10.23, ADR-073): hatches, glass and shadows,
 * photographed by the working engine from the drawing's own eye and laid under its lines. The
 * lines and the black of the cut stay vectors.
 *
 * Geometry: the drawing lies on the cut plane, s along the view line and z up. In perspective the
 * eye stands `distance` in front of that plane, at the vanishing point (s0, z0); the camera's
 * near plane is the cut plane itself, so a rectangle of the drawing is exactly the window the
 * camera looks through, moved by (−s0, −z0): an off-axis frustum. In an elevation the rays are
 * parallel and the window is the rectangle as it is. What stands before the plane is clipped,
 * and clipped from the shadows too, or the half cut away would darken the rooms.
 */
import {
  DirectionalLight,
  Matrix4,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Scene,
  Vector3,
  WebGLRenderer,
  type Camera,
  type Group,
} from "three";
import type { Vec2, Vec3, ViewLine } from "@grafita/core";
import type { Solid, ToneView } from "@grafita/views";
import { boundsOf, sphereOf } from "../scene/camera-math.ts";
import { buildSceneObjects, disposeSceneObjects } from "../scene/scene-objects.ts";
import { SHADOW_MAP_SIZE, sunSetup } from "../scene/sun-light.ts";
import { flattenGround } from "../scene/tone-material.ts";
import { BRUTALIST_DRAWING } from "../scene/tone-styles.ts";
import { materialsIn, recolourScene, setTones } from "./tone-stage.ts";

export interface TonePainter {
  /** The picture of the view's window, its longest side `side` pixels. */
  readonly paint: (view: ToneView, side: number) => ImageBitmap;
  readonly dispose: () => void;
}

export interface PictureAxes {
  /** The drawing's right. */
  readonly along: Vec2;
  /** Away from the viewer. */
  readonly into: Vec2;
}

export const axesOf = ({ a, b }: ViewLine): PictureAxes => {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
  return { along, into: { x: -along.y, y: along.x } };
};

export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

export const pictureSize = ({ w, h }: ToneView["rect"], side: number): PictureSize => {
  const scale = side / Math.max(w, h);
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
};

/** The camera that sees the drawing's rectangle, whole, on its near plane. */
export const pictureCamera = (view: ToneView, reach: number): Camera => {
  const { line, rect, perspective } = view;
  const { along, into } = axesOf(line);
  const depth = Math.min(view.depth, reach);
  const back = perspective?.distance ?? 0;
  const eye = perspective?.vanish ?? { x: 0, y: 0 };
  const [left, right] = [rect.x - eye.x, rect.x + rect.w - eye.x];
  const [bottom, top] = [rect.y - eye.y, rect.y + rect.h - eye.y];
  const camera =
    perspective === undefined
      ? new OrthographicCamera(left, right, top, bottom, 0, depth)
      : new PerspectiveCamera();
  if (perspective !== undefined) {
    camera.projectionMatrix.makePerspective(left, right, top, bottom, back, back + depth);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const at = new Vector3(
    line.a.x + along.x * eye.x - into.x * back,
    line.a.y + along.y * eye.x - into.y * back,
    eye.y,
  );
  const turn = new Matrix4().makeBasis(
    new Vector3(along.x, along.y, 0),
    new Vector3(0, 0, 1),
    new Vector3(-into.x, -into.y, 0),
  );
  camera.quaternion.setFromRotationMatrix(turn);
  camera.position.copy(at);
  camera.updateMatrixWorld(true);
  return camera;
};

/** The light falls over the viewer's left shoulder: it enters the rooms through the cut. */
const lightOf = ({ along, into }: PictureAxes): Vec3 => {
  const [side, front, up] = [-0.42, -0.62, 0.66];
  return {
    x: along.x * side + into.x * front,
    y: along.y * side + into.y * front,
    z: up,
  };
};

const cutBy = (objects: Group, plane: Plane): void => {
  for (const material of materialsIn(objects)) {
    Object.assign(material, { clippingPlanes: [plane], clipShadows: true });
    flattenGround(material);
  }
};

const sunOver = (solids: readonly Solid[], direction: Vec3): DirectionalLight => {
  const sun = new DirectionalLight(0xffffff, 1);
  const setup = sunSetup(direction, sphereOf(boundsOf(solids)));
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE * 2, SHADOW_MAP_SIZE * 2);
  sun.position.set(setup.position.x, setup.position.y, setup.position.z);
  sun.target.position.set(setup.target.x, setup.target.y, setup.target.z);
  const h = setup.halfSize;
  Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, far: setup.far });
  Object.assign(sun.shadow, { bias: setup.bias, normalBias: setup.normalBias / 2 });
  sun.shadow.camera.updateProjectionMatrix();
  return sun;
};

const paint = (renderer: WebGLRenderer, view: ToneView, size: PictureSize): void => {
  const axes = axesOf(view.line);
  const { a } = view.line;
  const { into, along } = axes;
  const objects = buildSceneObjects(view.solids, "brutalist");
  recolourScene(objects, BRUTALIST_DRAWING);
  cutBy(objects, new Plane(new Vector3(into.x, into.y, 0), -(into.x * a.x + into.y * a.y)));
  const sun = lightOf(axes);
  setTones(objects, BRUTALIST_DRAWING, { sun, bottom: 0, across: along });
  const scene = new Scene();
  const light = sunOver(view.solids, sun);
  scene.add(objects, light, light.target);
  renderer.setSize(size.width, size.height, false);
  const reach = sphereOf(boundsOf(view.solids)).radius * 4;
  renderer.render(scene, pictureCamera(view, reach));
  light.shadow.dispose();
  disposeSceneObjects(objects);
};

/** The picture without what lies in the cut earth: a pit's walls do not show through it. */
const withoutEarth = (
  image: OffscreenCanvas,
  { rect, earth }: ToneView,
  { width, height }: PictureSize,
): ImageBitmap => {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  if (context === null) return image.transferToImageBitmap();
  context.drawImage(image, 0, 0);
  Object.assign(context, { globalCompositeOperation: "destination-out" });
  context.setTransform(width / rect.w, 0, 0, -height / rect.h, 0, height);
  context.translate(-rect.x, -rect.y);
  context.beginPath();
  for (const ring of earth) {
    ring.forEach((p, i) => {
      if (i === 0) context.moveTo(p.x, p.y);
      else context.lineTo(p.x, p.y);
    });
    context.closePath();
  }
  context.fill();
  return canvas.transferToImageBitmap();
};

/** Keeps one hidden canvas for every picture; throws where there is no WebGL. */
export const createTonePainter = (): TonePainter => {
  const canvas = new OffscreenCanvas(1, 1);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  return {
    paint: (view, side) => {
      const size = pictureSize(view.rect, side);
      paint(renderer, view, size);
      return withoutEarth(canvas, view, size);
    },
    dispose: () => {
      renderer.dispose();
    },
  };
};
