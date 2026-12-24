import { extrude } from "@grafita/geometry";
import type { ElementId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { cutPlaneOf } from "../scene/cut-plane.ts";
import { photoScene, photoSolids } from "./photo-scene.ts";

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
  it("leaves out what lies wholly above a horizontal cut and keeps what it crosses", () => {
    const plane = cutPlaneOf({ direction: "horizontal", position: 1500 });
    const solids = [box("wall", 0, 2800), box("above", 3000, 5800), box("below", -150, 0)];
    expect(photoSolids(solids, plane).map((s) => s.source)).toEqual(["wall", "below"]);
    expect(photoSolids(solids)).toHaveLength(3);
  });

  it("lights the scene with the sky and the sun, and makes glass clear", () => {
    const scene = photoScene([box("wall", 0, 2800), box("pane", 0, 2000, "glass")], undefined);
    expect(scene.environment).not.toBeNull();
    const kinds = scene.children.map((c) => c.type);
    expect(kinds.filter((k) => k === "Mesh")).toHaveLength(2);
    expect(kinds).toContain("DirectionalLight");
    const glass = scene.children[1] as unknown as { material: { transmission: number } };
    expect(glass.material.transmission).toBe(1);
  });
});
