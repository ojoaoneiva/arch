import { BoxGeometry, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from "three";
import { extrude } from "@grafita/geometry";
import { vec3, waterOf, type ElementId } from "@grafita/core";
import { presetLight, type LightPlacement, type Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { environmentOf } from "../environment/environment.ts";
import { photoScene } from "./photo-scene.ts";

const square = [
  { x: 0, y: 0 },
  { x: 1000, y: 0 },
  { x: 1000, y: 1000 },
  { x: 0, y: 1000 },
];
const solidOf = (patch: Partial<Solid>): Solid => ({
  source: "s" as ElementId,
  mesh: extrude(square, 0, 1000),
  material: "wall",
  ...patch,
});

const drawn = (solid: Solid): Mesh => {
  const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ color: 0x804020 }));
  Object.assign(mesh.userData, { solid });
  return mesh;
};

const lamp: LightPlacement = {
  key: "lamp",
  source: "l" as ElementId,
  at: vec3(0, 0, 2600),
  toward: vec3(0, 0, -1),
  floor: 0,
  light: presetLight("spot-round"),
};

const night = environmentOf({ sun: vec3(0, 1, -0.7), weather: "clear", wind: 0 });
const made = (meshes: readonly Mesh[], environment = night) =>
  photoScene({
    root: new Object3D().add(...meshes),
    environment,
    luminaires: [lamp],
    lampPower: 1,
  });

const physical = (mesh: Mesh | undefined) =>
  mesh?.material as unknown as {
    transmission?: number;
    attenuationDistance?: number;
    emissiveIntensity: number;
    color: { getHex: () => number };
  };

describe("photorealistic render scene (M5C.7, M11.17)", () => {
  it("makes glass and water clear, and lets the lamps shine through them", () => {
    const water = { ...waterOf({ preset: "blue" }), depth: 1400, opening: square };
    const meshes = [
      drawn(solidOf({ material: "glass" })),
      drawn(solidOf({ material: "water", water })),
      drawn(solidOf({})),
    ];
    made(meshes);
    expect(physical(meshes[0]).transmission).toBe(1);
    expect(physical(meshes[1]).attenuationDistance).toBeCloseTo(water.clarity / 1000);
    expect(meshes.map((m) => m.visibleToShadowRays)).toEqual([false, false, true]);
    expect(physical(meshes[2]).color.getHex()).toBe(0x804020);
  });

  it("lights the lamps at night and not by day", () => {
    const day = environmentOf({ sun: vec3(0, -1, 1), weather: "clear", wind: 0 });
    const lights = (env: typeof night): number => {
      let count = 0;
      made([], env).scene.traverse((o) => (count += o.type === "SpotLight" ? 1 : 0));
      return count;
    };
    expect(lights(night)).toBe(1);
    expect(lights(day)).toBe(0);
    const face = drawn(solidOf({ lamp: "auto" }));
    made([face]);
    expect(physical(face).emissiveIntensity).toBeGreaterThan(1);
  });

  it("keeps the copies of a model, shares their material and frees what it made", () => {
    const leaves = new MeshStandardMaterial({ alphaTest: 0.5 });
    const plants = [1, 2].map(() => new InstancedMesh(new BoxGeometry(), leaves, 3));
    const { scene, dispose } = made(plants);
    expect(scene.environment).not.toBeNull();
    const [first, second] = plants.map((p) => p.material);
    expect(first).toBe(second);
    expect(first?.alphaTest).toBe(0.5);
    let freed = 0;
    first?.addEventListener("dispose", () => (freed += 1));
    dispose();
    expect(freed).toBe(1);
  });
});
