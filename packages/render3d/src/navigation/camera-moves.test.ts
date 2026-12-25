import { describe, expect, it } from "vitest";
import { vec3 } from "@grafita/core";
import { blendPose, easeInOut, poseAt, tween, TWEEN_MS, type Pose } from "./camera-tween.ts";
import { orbitStep } from "./orbit-keys.ts";
import type { MoveInput } from "./walk.ts";

const top: Pose = { eye: vec3(0, 0, 10000), target: vec3(0, 0, 0) };
const front: Pose = { eye: vec3(0, -10000, 0), target: vec3(0, 0, 0) };
const idle: MoveInput = { forward: 0, right: 0, up: 0, turn: 0, zoom: 0, run: false };
const distance = (p: Pose): number =>
  Math.hypot(p.eye.x - p.target.x, p.eye.y - p.target.y, p.eye.z - p.target.z);

describe("camera tween", () => {
  it("eases in and out", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.1)).toBeLessThan(0.1);
  });

  it("swings the eye around the target at a steady distance", () => {
    const mid = blendPose(top, front, 0.5);
    expect(distance(mid)).toBeCloseTo(10000);
    expect(mid.eye.z).toBeCloseTo(10000 * Math.cos(Math.PI / 4));
  });

  it("takes the short way round", () => {
    const a: Pose = {
      eye: vec3(10000 * Math.cos(3), 10000 * Math.sin(3), 0),
      target: vec3(0, 0, 0),
    };
    const b: Pose = {
      eye: vec3(10000 * Math.cos(-3), 10000 * Math.sin(-3), 0),
      target: vec3(0, 0, 0),
    };
    const mid = blendPose(a, b, 0.5);
    expect(mid.eye.x).toBeCloseTo(-10000);
    const back = blendPose(b, a, 0.5);
    expect(back.eye.x).toBeCloseTo(-10000);
  });

  it("moves the target in a line and zooms in log scale", () => {
    const near: Pose = { eye: vec3(1000, 0, 0), target: vec3(0, 0, 0) };
    const far: Pose = { eye: vec3(110000, 0, 0), target: vec3(10000, 0, 0) };
    const mid = blendPose(near, far, 0.5);
    expect(mid.target.x).toBeCloseTo(5000);
    expect(distance(mid)).toBeCloseTo(10000);
  });

  it("ends exactly at the destination", () => {
    const move = tween(top, front, 1000);
    expect(poseAt(move, 1000 + TWEEN_MS).done).toBe(true);
    expect(poseAt(move, 1000 + TWEEN_MS).pose).toBe(front);
    expect(poseAt(move, 1000 + TWEEN_MS / 2).done).toBe(false);
    expect(poseAt(move, 500).pose.eye.z).toBeCloseTo(10000);
    expect(poseAt(tween(top, front, 0, 0), 0).done).toBe(true);
  });
});

describe("orbit keys", () => {
  const iso: Pose = { eye: vec3(-10000, -10000, 10000), target: vec3(0, 0, 0) };

  it("moves eye and target together, forward and sideways", () => {
    const fwd = orbitStep(iso, { ...idle, forward: 1 }, 0.1);
    expect(fwd.target.x).toBeGreaterThan(0);
    expect(fwd.target.y).toBeGreaterThan(0);
    expect(distance(fwd)).toBeCloseTo(distance(iso));
    const right = orbitStep(iso, { ...idle, right: 1 }, 0.1);
    expect(right.target.x).toBeGreaterThan(0);
    expect(right.target.y).toBeLessThan(0);
  });

  it("pans up the screen when looking straight down", () => {
    const moved = orbitStep(top, { ...idle, forward: 1, run: true }, 0.1);
    expect(moved.target.y).toBeGreaterThan(0);
    expect(moved.target.x).toBeCloseTo(0);
  });

  it("turns around the target and zooms without passing it", () => {
    const turned = orbitStep(iso, { ...idle, turn: 1 }, 1.5);
    expect(distance(turned)).toBeCloseTo(distance(iso));
    expect(turned.eye.x).not.toBeCloseTo(iso.eye.x);
    const closer = orbitStep(iso, { ...idle, zoom: 1 }, 0.2);
    expect(distance(closer)).toBeLessThan(distance(iso));
    const inside = orbitStep(iso, { ...idle, zoom: 1 }, 100);
    expect(distance(inside)).toBeCloseTo(300);
    expect(orbitStep(iso, idle, 1)).toEqual(iso);
  });
});
