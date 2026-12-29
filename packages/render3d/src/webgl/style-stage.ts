/// <reference lib="dom" />
/**
 * The light, background and tone of a 3D style (M5C.5, see scene/styles.ts) put on the stage.
 * The realistic style also gets a soft environment (three's own RoomEnvironment, built here,
 * nothing fetched), so physical materials pick up reflections.
 */
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  NoToneMapping,
  PMREMGenerator,
  SRGBColorSpace,
  Vector3,
  type Camera,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Vec3 } from "@grafita/core";
import type { StyleLook } from "../scene/styles.ts";
import type { Stage } from "./stage.ts";

/** The key light comes from the camera's upper left and a little in front. */
const KEY_FROM = new Vector3(-0.55, 0.55, 0.63).normalize();
const hex = (c: number): string => `#${c.toString(16).padStart(6, "0")}`;

const gradient = (top: number, bottom: number): Texture => {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: 2, height: 256 });
  const context = canvas.getContext("2d");
  if (context !== null) {
    const fill = context.createLinearGradient(0, 0, 0, 256);
    fill.addColorStop(0, hex(top));
    fill.addColorStop(1, hex(bottom));
    context.fillStyle = fill;
    context.fillRect(0, 0, 2, 256);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const disposeBackground = (stage: Stage): void => {
  const { background, environment } = stage.scene;
  if (background instanceof CanvasTexture) background.dispose();
  environment?.dispose();
};

const environmentOf = (stage: Stage): Texture => {
  const generator = new PMREMGenerator(stage.renderer);
  const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  generator.dispose();
  return texture;
};

/** Puts the style's light, background, tone mapping and environment on the stage. */
export const applyLook = (stage: Stage, look: StyleLook): void => {
  const { light } = look;
  stage.hemisphere.color.setHex(light.sky);
  stage.hemisphere.groundColor.setHex(light.ground);
  Object.assign(stage.hemisphere, { intensity: light.hemisphere });
  Object.assign(stage.ambient, { intensity: light.ambient });
  stage.sun.color.setHex(light.sunColor);
  Object.assign(stage.sun, { intensity: light.sun });
  Object.assign(stage.sun.shadow, { radius: light.softness });
  disposeBackground(stage);
  const [top, bottom] = look.background;
  const realistic = look.surface === "standard";
  Object.assign(stage.scene, {
    background: top === bottom ? new Color(top) : gradient(top, bottom),
    environment: realistic ? environmentOf(stage) : null,
    environmentIntensity: 0.55,
  });
  Object.assign(stage.renderer, {
    toneMapping: realistic ? ACESFilmicToneMapping : NoToneMapping,
    toneMappingExposure: 1.05,
  });
};

/** Keeps the key light at the camera's upper left, aimed at what it orbits. */
export const placeKey = (stage: Stage, camera: Camera): void => {
  const from = KEY_FROM.clone().applyQuaternion(camera.quaternion);
  const target = stage.controls.target;
  const reach = camera.position.distanceTo(target) + 1;
  stage.key.position.copy(target).addScaledVector(from, reach);
  stage.key.target.position.copy(target);
};

/** The key light grows when no sun shines, or the faces would all read alike. */
export const setKey = (stage: Stage, light: StyleLook["light"], sunny: boolean): void => {
  Object.assign(stage.key, { intensity: sunny ? light.key : (light.keyAlone ?? light.key) });
};

/** The sun's direction for the style: the view's sun, else the studio lamp, if any. */
export const sunFor = (look: StyleLook, sun: Vec3 | undefined): Vec3 | undefined => {
  const lamp = sun ?? look.light.studio;
  if (lamp === undefined) return undefined;
  const length = Math.hypot(lamp.x, lamp.y, lamp.z);
  return { x: lamp.x / length, y: lamp.y / length, z: lamp.z / length };
};
