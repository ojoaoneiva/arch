import { extrude } from "@grafita/geometry";
import type { ElementId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { disposePhotoScene, photoScene } from "./photo-scene.ts";

const square = [
  { x: 0, y: 0 },
  { x: 1000, y: 0 },
  { x: 1000, y: 1000 },
  { x: 0, y: 1000 },
];
const box = (id: string, z0: number, z1: number, material: Solid["material"] = "wall"): Solid => ({
  source: id as ElementId,
  mesh: extrude(square, z0, z1),
  material,
});

describe("photorealistic render scene (M5C.7)", () => {
  it("lights the scene with the sky and the sun, and makes glass clear", () => {
    const scene = photoScene([box("wall", 0, 2800), box("pane", 0, 2000, "glass")], undefined);
    expect(scene.environment).not.toBeNull();
    const kinds = scene.children.map((c) => c.type);
    expect(kinds.filter((k) => k === "Mesh")).toHaveLength(2);
    expect(kinds).toContain("DirectionalLight");
    const glass = scene.children[1] as unknown as { material: { transmission: number } };
    expect(glass.material.transmission).toBe(1);
  });

  it("frees the meshes and the sky, and follows a given sun", () => {
    const scene = photoScene([box("wall", 0, 2800)], { x: 1, y: 2, z: 3 });
    const light = scene.children.find((c) => c.type === "DirectionalLight");
    expect(light?.position.toArray()).toEqual([1, 2, 3]);
    let freed = 0;
    scene.traverse((o) => {
      const mesh = o as unknown as {
        geometry?: { addEventListener: (e: string, f: () => void) => void };
      };
      mesh.geometry?.addEventListener("dispose", () => (freed += 1));
    });
    disposePhotoScene(scene);
    expect(freed).toBe(1);
  });

  it("keeps a solid's own colour, with a matte finish", () => {
    const coloured: Solid = { ...box("sofa", 0, 400, "furniture"), color: [0.5, 0.25, 0] };
    const scene = photoScene([coloured], undefined);
    const mesh = scene.children[0] as unknown as {
      material: { color: { toArray: () => number[] }; roughness: number };
    };
    expect(mesh.material.color.toArray()).toEqual([0.5, 0.25, 0]);
    expect(mesh.material.roughness).toBeGreaterThan(0.1);
  });
});
