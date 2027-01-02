import type { ElementId } from "@grafita/core";
import { mix, rgb, toHex, type Solid, type SolidMaterial } from "@grafita/views";
import { MeshBasicMaterial, type Mesh, type ShaderMaterial } from "three";
import { describe, expect, it } from "vitest";
import { recolourScene, setTones } from "../webgl/tone-stage.ts";
import { buildSceneObjects, disposeSceneObjects } from "./scene-objects.ts";
import { applySelection } from "./selection-look.ts";
import { styleLook } from "./styles.ts";
import { flattenGround, recolourTone, setToneScene, tintTone } from "./tone-material.ts";

const MATERIALS: readonly SolidMaterial[] = [
  "wall",
  "slab",
  "floor",
  "ceiling",
  "glass",
  "frame",
  "furniture",
  "structure",
  "terrain",
  "vegetation",
  "water",
];

const solid = (material: SolidMaterial, id: string): Solid =>
  ({
    source: id,
    material,
    mesh: { positions: [0, 0, 0, 1000, 0, 0, 0, 1000, 0], indices: [0, 1, 2] },
  }) as unknown as Solid;

const light = (hex: number): number => rgb(hex).reduce((sum, c) => sum + c, 0);
const materialOf = (child: unknown): ShaderMaterial => (child as Mesh).material as ShaderMaterial;
const hexOf = (material: ShaderMaterial, name: string): number =>
  (material.uniforms[name] as { value: { getHex: () => number } }).value.getHex();

describe("flat-tone styles", () => {
  it("has every tone of every material, and never the project's finishes", () => {
    for (const style of ["white", "brutalist", "garden", "monochrome"] as const) {
      const look = styleLook(style);
      expect(look.finishes).toBe(false);
      for (const material of MATERIALS)
        expect(Object.values(look.tones?.faces[material] ?? {})).toHaveLength(5);
    }
  });

  it("keeps top, light and shade of a white wall apart, on the measured colours", () => {
    const wall = styleLook("white").tones?.faces.wall;
    expect(wall?.lit).toBe(0xf2f3ed);
    expect(wall?.shade).toBe(0xc6c7c2);
    expect(light(wall?.top ?? 0)).toBeGreaterThan(light(wall?.lit ?? 0));
  });

  it("prints Brutalista on its paper and cuts in its ink", () => {
    const look = styleLook("brutalist");
    expect(look.background).toEqual([0xf0ece0, 0xf0ece0]);
    expect(look.cap).toBe(0x141312);
  });

  it("mixes Monocromático from the ink, light or full", () => {
    const pink = { color: "#b57b93", fill: 1 };
    const wall = styleLook("monochrome", pink).tones?.faces.wall;
    expect(wall?.lit).toBe(toHex(mix([1, 1, 1], rgb(0xb57b93), 0.62)));
    expect(styleLook("monochrome", { ...pink })).toBe(styleLook("monochrome", pink));
  });
});

describe("flat-tone materials", () => {
  const solids = [solid("wall", "a"), solid("wall", "b"), solid("glass", "c")];

  it("shares one material per kind and recolours it without building again", () => {
    const group = buildSceneObjects(solids, "monochrome");
    const [a, b, c] = group.children.map(materialOf) as [
      ShaderMaterial,
      ShaderMaterial,
      ShaderMaterial,
    ];
    expect(a).toBe(b);
    expect(c.transparent).toBe(true);
    const pink = styleLook("monochrome", { color: "#b57b93", fill: 1 });
    recolourScene(group, pink);
    expect(hexOf(a, "uLit")).toBe(pink.tones?.faces.wall.lit);
    expect(group.children.map(materialOf)[0]).toBe(a);
    disposeSceneObjects(group);
  });

  it("tints only what is selected, and lifts the foot of Branco from the model's bottom", () => {
    const group = buildSceneObjects(solids, "white");
    const look = styleLook("white");
    applySelection(group, new Set(["a" as ElementId]));
    const [a, b] = group.children.map(materialOf) as [ShaderMaterial, ShaderMaterial];
    expect(a.uniforms["uTinted"]?.value).toBeGreaterThan(0);
    expect(b.uniforms["uTinted"]?.value).toBe(0);
    setTones(group, look, { sun: undefined, bottom: 500 });
    expect(a.uniforms["uBaseTop"]?.value).toBe(500 + (look.tones?.base?.height ?? 0));
    applySelection(group, new Set());
    expect(materialOf(group.children[0])).toBe(b);
    disposeSceneObjects(group);
  });

  it("strokes the ground's shadow, unless a section asks for a flat one", () => {
    const group = buildSceneObjects([solid("terrain", "t"), solid("floor", "f")], "brutalist");
    const [terrain, floor] = group.children.map(materialOf) as [ShaderMaterial, ShaderMaterial];
    expect(terrain.defines["HATCH"]).toBe(1);
    expect(terrain.uniforms["uGround"]?.value).toBe(1);
    expect(floor.uniforms["uGround"]?.value).toBe(0);
    flattenGround(terrain);
    expect(terrain.uniforms["uGround"]?.value).toBe(0);
    disposeSceneObjects(group);
  });

  it("turns the ceilings' lines to a section's eye, and leaves other materials alone", () => {
    const [group] = [buildSceneObjects([solid("ceiling", "c")], "brutalist")];
    const ceiling = materialOf(group.children[0]);
    const scene = { sun: { x: 0, y: 0, z: 1 }, bottom: 0, across: { x: 0, y: 1 } };
    setToneScene(ceiling, styleLook("brutalist"), scene);
    expect(ceiling.uniforms["uAcross"]?.value).toMatchObject({ x: 0, y: 1 });
    const plain = new MeshBasicMaterial({ color: 0x123456 });
    setToneScene(plain, styleLook("brutalist"), scene);
    recolourTone(plain, styleLook("monochrome"));
    flattenGround(plain);
    expect(tintTone(plain, 0xff0000, 1)).toBe(false);
    expect(plain.color.getHex()).toBe(0x123456);
    const lit = hexOf(ceiling, "uLit");
    recolourTone(ceiling, styleLook("grey"));
    expect(hexOf(ceiling, "uLit")).toBe(lit);
    disposeSceneObjects(group);
  });
});
