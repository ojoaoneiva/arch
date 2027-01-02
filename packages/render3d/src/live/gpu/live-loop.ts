/// <reference lib="dom" />
/**
 * The frame loop of the live view (M7.3, M7.4): it runs only while something changes on screen
 * (the camera moving, an environment easing in, rain falling, wind blowing) and stops by
 * itself when the picture is still. While the camera moves, slow frames lower the drawing
 * scale (dynamic resolution); once it stops, a full-scale frame is drawn.
 */
import { Frustum, Matrix4 } from "three";
import { WATER_TIME } from "../../realistic/gpu/water-material.ts";
import {
  blendEnvironment,
  ENVIRONMENT_BLEND_SECONDS,
  type Environment,
} from "../../environment/environment.ts";
import { cubeMatrix, type TurnListener } from "../../scene/cube-turn.ts";
import { easeInOut } from "../../navigation/camera-tween.ts";
import { fitGrips } from "../../scene/overlay-objects.ts";
import type { MirrorPace, MirrorTurns } from "../../realistic/mirror-turns.ts";
import { nextResolution } from "../quality.ts";
import { toScene } from "../../realistic/realistic-geometry.ts";
import { levelNow, type Live } from "./live-state.ts";

const MOVING_MS = 250;
const SKY_EVERY_MS = 250;
const LAMPS_EVERY_MS = 500;
/** Under this much wind nothing sways. */
const STILL_AIR = 0.01;

export const pixelRatioOf = (live: Live): number =>
  Math.min(globalThis.devicePixelRatio, levelNow(live).pixelRatio) *
  (live.moving ? live.resolution.scale : 1);

const exposureOf = (live: Live, env: Environment): number =>
  live.stage?.exposure ?? env.exposure * 2 ** live.exposure;

/** Eases the environment towards its target; whether it is still on its way. */
const easeEnvironment = (live: Live, now: number): boolean => {
  const blend = live.blend;
  if (blend === undefined || live.stage === undefined) return false;
  const t = Math.min(1, (now - blend.start) / (ENVIRONMENT_BLEND_SECONDS * 1000));
  const env = blendEnvironment(blend.from, blend.to, easeInOut(t));
  const sky = t >= 1 || now - live.lastSky > SKY_EVERY_MS;
  live.stage.apply(env, sky);
  Object.assign(live, {
    environment: env,
    blend: t >= 1 ? undefined : blend,
    lastSky: sky ? now : live.lastSky,
  });
  return t < 1;
};

/**
 * Dynamic resolution while moving; full scale once still. What a move found out about the
 * machine is kept for the next one, which then starts fluid.
 */
const adapt = (live: Live, now: number, ms: number): boolean => {
  const moving = now - live.lastMove < MOVING_MS;
  const before = pixelRatioOf(live);
  // The frame that starts a move lasted as long as the rest before it.
  const resolution = live.moving && moving ? nextResolution(live.resolution, ms) : live.resolution;
  Object.assign(live, { moving, resolution });
  if (pixelRatioOf(live) !== before) {
    live.renderer?.setPixelRatio(pixelRatioOf(live));
    Object.assign(live, { dirty: true });
  }
  return moving;
};

/** The lamps' turn: which are lit follows the camera; a shadow still fading asks for frames. */
const lamps = (live: Live, now: number, ms: number): boolean => {
  if (!live.fading && now - live.lastLamps < LAMPS_EVERY_MS) return false;
  const state = {
    night: live.environment.night,
    power: live.lampPower,
    eye: live.cam.pose().eye,
  };
  const fading = live.lamps.apply(state, Math.min(ms, 50));
  Object.assign(live, { lastLamps: now, fading });
  return fading;
};

const weather = (live: Live, now: number, ms: number): boolean => {
  const env = live.environment;
  const eye = live.cam.pose().eye;
  const fading = lamps(live, now, ms);
  live.rain.apply(env.rain, toScene(eye));
  if (live.renderer !== undefined)
    Object.assign(live.renderer, { toneMappingExposure: exposureOf(live, env) });
  return fading || env.rain > 0.01 || env.wind > STILL_AIR;
};

export const drawLive = (live: Live, onTurn: TurnListener | undefined): void => {
  const { renderer, stage } = live;
  if (renderer === undefined || stage === undefined || !live.ready) return;
  live.cam.fitDepth();
  fitGrips(live.overlay, live.cam.camera, renderer.domElement.clientHeight);
  live.models?.update(toScene(live.cam.pose().eye));
  if (live.environment.wind > STILL_AIR) stage.reshadow();
  live.content?.materials.mirrors.face(live.cam.camera.position);
  if (live.pipeline === undefined) renderer.render(stage.scene, live.cam.camera);
  else live.pipeline.render();
  const pose = live.cam.pose();
  onTurn?.(cubeMatrix(pose.eye, pose.target, live.north));
  Object.assign(live, { dirty: false });
};

/** Thirty times a second is smooth enough for ripples. */
const WATER_EVERY_MS = 32;
const view = { frustum: new Frustum(), matrix: new Matrix4() };

/** Whether there is moving water on screen, and someone to see it. */
const rippling = (live: Live): boolean => {
  const waters = live.content?.waters ?? [];
  if (live.stillWater || waters.length === 0 || !document.hasFocus()) return false;
  const { projectionMatrix, matrixWorldInverse } = live.cam.camera;
  view.frustum.setFromProjectionMatrix(
    view.matrix.multiplyMatrices(projectionMatrix, matrixWorldInverse),
  );
  return waters.some((box) => view.frustum.intersectsBox(box));
};

/** Moves the water on; whether it is time to draw it again. */
const flow = (live: Live, now: number): boolean => {
  const ms = now - live.lastDraw;
  if (ms < WATER_EVERY_MS) return false;
  Object.assign(WATER_TIME, { value: WATER_TIME.value + Math.min(ms, 100) / 1000 });
  return true;
};

/** The mirrors wait their turn on a machine that falls behind, and rest while only water moves. */
const paceOf = (live: Live, changing: boolean): MirrorPace => {
  if (changing) return live.resolution.scale < 1 ? "turns" : "all";
  return live.dirty ? "all" : "still";
};

/** One step of what moves but the water: the environment, the camera, the weather, the lamps. */
const changes = (live: Live, now: number, ms: number): boolean => {
  const easing = easeEnvironment(live, now);
  const moving = adapt(live, now, ms);
  const animated = weather(live, now, ms);
  return easing || moving || animated;
};

/** Once still, one more picture for the mirrors that waited. */
const settle = (live: Live, changing: boolean, turns: MirrorTurns | undefined): void => {
  if (!changing && turns?.stale() === true) Object.assign(live, { dirty: true });
};

/** One frame, drawn if something is to be seen; whether another is due. */
const frame = (live: Live, onTurn: TurnListener | undefined, now: number, ms: number): boolean => {
  const changing = changes(live, now, ms);
  const water = rippling(live);
  const ripple = water && flow(live, now);
  const turns = live.content?.materials.mirrors.turns;
  settle(live, changing, turns);
  if (live.dirty || changing || ripple) {
    turns?.begin(paceOf(live, changing));
    drawLive(live, onTurn);
    Object.assign(live, { lastDraw: now });
  }
  return changing || water || live.dirty;
};

/** Starts the loop if it is not running; it stops itself when nothing changes. */
export const wake = (live: Live, onTurn: TurnListener | undefined): void => {
  Object.assign(live, { dirty: true });
  if (live.looping || live.renderer === undefined) return;
  let last = performance.now();
  const tick = (now: number): void => {
    const ms = now - last;
    last = now;
    if (frame(live, onTurn, now, ms)) return;
    void live.renderer?.setAnimationLoop(null);
    Object.assign(live, { looping: false });
  };
  Object.assign(live, { looping: true });
  void live.renderer.setAnimationLoop(tick);
};
