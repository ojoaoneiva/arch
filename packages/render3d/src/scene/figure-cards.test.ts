import { DEFAULT_ENTOURAGE, vec3, type ElementId } from "@grafita/core";
import type { FigureCard } from "@grafita/views";
import { Group, Mesh, PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { ANGLES, shareOf } from "./card-shader.ts";
import { addFigures, disposeFigures, lookingDown, selectFigures } from "./figure-cards.ts";
import { pickable } from "./selection-look.ts";
import { styleLook } from "./styles.ts";

const card = (source: string, figure: FigureCard["figure"]): FigureCard => ({
  ...DEFAULT_ENTOURAGE,
  source: source as ElementId,
  figure,
  base: vec3(0, 0, 0),
  seed: 3,
});
const PALM = { kind: "plant", model: "coconut-palm", variant: 0 } as const;
const cards = [card("a", PALM), card("b", PALM), card("p", { kind: "person", figure: "walking" })];

const built = (): Group => {
  const group = new Group();
  const proxy = new Mesh();
  Object.assign(proxy.userData, { source: "a" });
  group.add(proxy);
  addFigures(group, cards, styleLook("garden").tones?.figures);
  return group;
};

describe("the flat figures in 3D (M10.26)", () => {
  it("shows the drawings in shares that always add up to one", () => {
    for (const person of [true, false])
      for (let degrees = -90; degrees <= 90; degrees += 1) {
        const shares = ANGLES.map((angle) => shareOf(angle, degrees, person));
        expect(shares.every((s) => s >= 0)).toBe(true);
        expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      }
    expect(shareOf("side", 5, false)).toBe(1);
    expect(shareOf("iso", 35, false)).toBe(1);
    expect(shareOf("side", 35, true)).toBe(1);
    expect(shareOf("top", 80, false)).toBe(1);
  });

  it("draws one mesh per drawing and angle, whatever the number of plants", () => {
    const group = built();
    const drawn = group.children.filter((c) => c.userData["cards"] !== undefined);
    // The palm from three angles, the person from two.
    expect(drawn).toHaveLength(5);
    expect(group.children[0]?.visible).toBe(false);
    disposeFigures(group);
  });

  it("is hit by the plant's volume and the person's box, not by the drawings", () => {
    const hits = pickable(built()).map((m) => m.userData["source"] as string);
    expect(hits).toEqual(["a", "p"]);
  });

  it("marks the selected plant only", () => {
    const group = built();
    selectFigures(group, new Set(["b" as ElementId]));
    const mesh = group.children.find((c) => c.userData["cards"] !== undefined) as Mesh;
    const look = mesh.geometry.getAttribute("aLook");
    expect([look.getY(0), look.getY(1)]).toEqual([0, 1]);
  });

  it("reads how far down the camera looks", () => {
    const camera = new PerspectiveCamera();
    camera.up.set(0, 0, 1);
    camera.position.set(0, -1000, 1000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    expect(lookingDown(camera)).toBeCloseTo(45);
  });
});
