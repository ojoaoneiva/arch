import { describe, expect, it } from "vitest";
import { Group, LineSegments, Mesh, MeshStandardMaterial, Plane, Vector3 } from "three";
import { vec3, type ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import { boundsOf, depthRange, fitDistance, presetDirection, sphereOf } from "./camera-math.ts";
import {
  buildSceneObjects,
  colorOf,
  disposeSceneObjects,
  REVEALED_COLOR,
} from "./scene-objects.ts";
import { sunSetup } from "./sun-light.ts";
import { applySelection, pickable, SELECTION_COLOR } from "./selection-look.ts";
import { lookOf, styleLook, STYLES_3D } from "./styles.ts";
import { showCutAndSelection } from "../webgl/cut-view.ts";

const solid = (material: Solid["material"]): Solid => ({
  source: "w" as ElementId,
  mesh: box({ x: 0, y: 0 }, { x: 1000, y: 200, z0: 0, z1: 2800 }),
  material,
});

describe("3D scene", () => {
  it("builds meshes with their element, and lines only for furniture seen through a cut", () => {
    const empty: Solid = {
      source: "e" as ElementId,
      mesh: { positions: [], indices: [] },
      material: "wall",
    };
    const group = buildSceneObjects([solid("wall"), solid("glass"), empty], "porcelain");
    const meshes = group.children.filter((o) => o instanceof Mesh);
    expect(meshes).toHaveLength(2);
    expect(meshes[0]?.userData["source"]).toBe("w");
    expect(meshes[1]?.castShadow).toBe(false);
    expect(group.children.some((o) => o instanceof LineSegments)).toBe(false);
    const sofa = buildSceneObjects([solid("furniture")], "grey");
    expect(sofa.children.filter((o) => o instanceof LineSegments)).toHaveLength(1);
    disposeSceneObjects(group);
    disposeSceneObjects(sofa);
    expect(lookOf("shaded", "floor").color).not.toBe(lookOf("porcelain", "floor").color);
  });

  it("frames the model and turns standard views with north", () => {
    const bounds = boundsOf([solid("wall")]);
    expect(bounds?.max.z).toBe(2800);
    expect(boundsOf([])).toBeUndefined();
    const sphere = sphereOf(bounds);
    expect(sphere.center.z).toBe(1400);
    expect(sphereOf(undefined).radius).toBe(5000);
    expect(fitDistance({ center: vec3(0, 0, 0), radius: 1000 }, 60)).toBeCloseTo(2000);
    expect(fitDistance({ center: vec3(0, 0, 0), radius: 1000 }, 60, 0.5)).toBeGreaterThan(2000);
    const front = presetDirection("front", Math.PI / 2);
    expect(front.x).toBeCloseTo(1);
    for (const preset of ["top", "back", "left", "right", "iso"] as const) {
      const d = presetDirection(preset, 0);
      expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1);
    }
    const iso = presetDirection("iso", 0);
    expect((Math.asin(iso.z) * 180) / Math.PI).toBeCloseTo(35.264, 3);
  });

  it("keeps the depth range tight around what the camera orbits (M5B.6)", () => {
    expect(depthRange(30_000, 10_000)).toEqual({ near: 300, far: 70_000 });
    expect(depthRange(100, 10_000).near).toBe(5);
  });

  it("puts the sun along its direction and hides it below the horizon", () => {
    const sphere = { center: vec3(0, 0, 0), radius: 1000 };
    const up = sunSetup(vec3(0, 0, 1), sphere);
    expect(up.position.z).toBe(2000);
    expect(up.visible).toBe(true);
    expect(sunSetup(vec3(0, 1, -0.1), sphere).visible).toBe(false);
    // M5B.6: the shadow test is shifted about one texel off the face, so lit faces do not
    // shadow themselves in crawling stripes.
    expect(up.bias).toBeLessThan(0);
    expect(up.normalBias).toBeCloseTo(((sphere.radius * 2.2) / 2048) * 1.5);
  });
});

describe("finish colours (M5B.21)", () => {
  const solid = {
    source: "00000000-0000-4000-8000-000000000001" as never,
    mesh: { positions: [], indices: [] },
    material: "floor" as const,
    color: [1, 0.5, 0] as const,
  };
  it("takes the finish's colour in the shaded style only", () => {
    expect(colorOf("shaded", solid)).toBe(0xff8000);
    expect(colorOf("porcelain", solid)).toBe(
      colorOf("porcelain", { ...solid, color: undefined } as never),
    );
  });
});

describe("selection in 3D (M5C.3)", () => {
  const skin: Solid = { ...solid("wall"), source: "skin" as ElementId, pickThrough: true };
  it("picks through paint skins", () => {
    const group = buildSceneObjects([solid("wall"), skin], "porcelain");
    expect(pickable(group).map((m) => m.userData["source"] as string)).toEqual(["w"]);
    disposeSceneObjects(group);
  });

  it("keeps the tint when the cut plane is put on or taken away after it (M10.5)", () => {
    const group = buildSceneObjects([solid("wall")], "grey");
    const mesh = group.children[0] as Mesh;
    const ids = new Set(["w" as ElementId]);
    const hex = (): number =>
      (mesh.material as unknown as { color: { getHex: () => number } }).color.getHex();
    const state = {
      objects: group,
      caps: new Group(),
      sphere: sphereOf(undefined),
      cap: 0,
      ghost: true,
    };
    showCutAndSelection(state, { plane: undefined, selection: ids });
    const tinted = hex();
    expect(tinted).not.toBe(lookOf("grey", "wall").color);
    showCutAndSelection(state, { plane: new Plane(new Vector3(0, 0, -1), 1000), selection: ids });
    showCutAndSelection(state, { plane: undefined, selection: ids });
    expect(hex()).toBe(tinted);
    showCutAndSelection(state, { plane: undefined, selection: new Set() });
    expect(hex()).toBe(lookOf("grey", "wall").color);
    disposeSceneObjects(group);
  });

  it("tints the selection, outlines it apart and puts it back", () => {
    const group = buildSceneObjects([solid("wall")], "porcelain");
    const mesh = group.children[0] as Mesh;
    const base = mesh.material;
    const id = mesh.userData["surfaceId"] as number;
    applySelection(group, new Set(["w" as ElementId]));
    expect(mesh.material).not.toBe(base);
    expect(mesh.userData["surfaceId"]).not.toBe(id);
    const color = (mesh.material as unknown as { color: { getHex: () => number } }).color;
    expect(color.getHex()).not.toBe(lookOf("porcelain", "wall").color);
    expect(color.getHex()).not.toBe(SELECTION_COLOR);
    applySelection(group, new Set(["w" as ElementId]));
    applySelection(group, new Set());
    expect(mesh.material).toBe(base);
    expect(mesh.userData["surfaceId"]).toBe(id);
    disposeSceneObjects(group);
  });
});

describe("render styles (M5C.5)", () => {
  it("gives every style a look; the wooden model leaves glass out, realistic is physical", () => {
    for (const style of STYLES_3D) expect(styleLook(style).palette.wall.opacity).toBe(1);
    const wood = buildSceneObjects([solid("glass"), solid("wall")], "model-wood");
    expect(wood.children[0]?.visible).toBe(false);
    expect(pickable(wood)).toHaveLength(1);
    const real = buildSceneObjects([solid("wall")], "realistic");
    expect((real.children[0] as Mesh).material).toBeInstanceOf(MeshStandardMaterial);
    expect(styleLook("realistic").edges).toBeUndefined();
    const grey = styleLook("grey").edges;
    expect(grey?.contour.relative).toBeUndefined();
    expect([grey?.jump.relative, grey?.crease.relative]).toEqual([true, true]);
    const finish = { ...solid("floor"), color: [1, 0, 0] as const };
    expect(colorOf("realistic", finish)).toBe(0xff0000);
    expect(colorOf("grey", finish)).toBe(lookOf("grey", "floor").color);
    disposeSceneObjects(wood);
    disposeSceneObjects(real);
  });

  it("shows what a view hides in its own colour, over the rest made faint (M11.5)", () => {
    const solids: readonly Solid[] = [
      { ...solid("wall"), revealed: true },
      { ...solid("wall"), veiled: true },
      { ...solid("wall"), faded: true },
    ];
    const { children } = buildSceneObjects(solids, "porcelain");
    const [hidden, rest, outside] = children.filter((o) => o instanceof Mesh);
    const look = (mesh: Mesh | undefined) => mesh?.material as MeshStandardMaterial;
    expect(look(hidden).color.getHex()).toBe(REVEALED_COLOR);
    expect(look(hidden).opacity).toBe(1);
    expect(look(rest).opacity).toBeGreaterThan(look(outside).opacity);
    expect(look(rest).opacity).toBeLessThan(1);
    expect(rest?.castShadow).toBe(false);
    expect([hidden, rest, outside].map((m) => m?.userData["pickThrough"] as boolean)).toEqual([
      false,
      false,
      true,
    ]);
  });
});
