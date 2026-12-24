/**
 * The scene of the photorealistic render (M5C.7, ADR-056): the solids with physical materials
 * from the realistic style (concrete, light floor, wood, linen; clear glass), a sky that lights
 * everything a little and the sun. Built once per render and thrown away after it.
 *
 * Path tracing follows the light: rays leave the camera, bounce on the surfaces by their
 * roughness and reach the sky or the sun. A cut plane cannot clip rays, so the render leaves
 * out whatever lies wholly on the cut side (the floors above a horizontal cut); what the plane
 * crosses stays whole.
 */
import {
  Color,
  type BufferGeometry,
  DirectionalLight,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Scene,
  type Material,
} from "three";
import { GradientEquirectTexture } from "three-gpu-pathtracer";
import type { Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { keeps, type CutPlane } from "../scene/cut-plane.ts";
import { geometryOf } from "../scene/scene-objects.ts";
import { lookOf } from "../scene/styles.ts";

/** Whether any corner of the solid lies on the kept side of the plane. */
const kept = (solid: Solid, plane: CutPlane): boolean => {
  const p = solid.mesh.positions;
  for (let i = 0; i + 2 < p.length; i += 3) {
    if (keeps(plane, { x: p[i] ?? 0, y: p[i + 1] ?? 0, z: p[i + 2] ?? 0 })) return true;
  }
  return false;
};

/** The solids the render draws: all, or those the cut leaves at least in part. */
export const photoSolids = (solids: readonly Solid[], plane?: CutPlane): readonly Solid[] =>
  plane === undefined ? solids : solids.filter((s) => kept(s, plane));

const materialOf = (solid: Solid): Material => {
  const look = lookOf("realistic", solid.material);
  const color = solid.color === undefined ? new Color(look.color) : new Color(...solid.color);
  if (solid.material === "glass")
    return new MeshPhysicalMaterial({ color, roughness: 0.02, transmission: 1, thickness: 6 });
  return new MeshStandardMaterial({ color, roughness: look.roughness ?? 0.85, metalness: 0 });
};

/** A low warm sun, as on the interior reference, when the view has none. */
const DEFAULT_SUN: Vec3 = { x: -0.55, y: -0.7, z: 0.45 };

/** The scene to trace: physical solids, the sky as the environment and the sun. */
export const photoScene = (solids: readonly Solid[], sun: Vec3 | undefined): Scene => {
  const scene = new Scene();
  for (const solid of solids) {
    if (solid.skin === true && solid.material === "glass") continue;
    scene.add(new Mesh(geometryOf(solid), materialOf(solid)));
  }
  const sky = new GradientEquirectTexture(256);
  sky.topColor.set(0x9fc3e6);
  sky.bottomColor.set(0xf2e6d4);
  sky.update();
  scene.environment = sky;
  scene.background = sky;
  // The sky texture has its zenith on +y; the model has it on +z.
  scene.environmentRotation.set(Math.PI / 2, 0, 0);
  scene.backgroundRotation.set(Math.PI / 2, 0, 0);
  const to = sun ?? DEFAULT_SUN;
  const light = new DirectionalLight(0xffe2b8, 3.2);
  light.position.set(to.x, to.y, to.z);
  scene.add(light, light.target);
  return scene;
};

/** Frees the geometry and materials of a traced scene. */
export const disposePhotoScene = (scene: Scene): void => {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const mesh = object as Mesh<BufferGeometry, Material>;
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  const sky = scene.environment as { dispose: () => void } | null;
  sky?.dispose();
};
