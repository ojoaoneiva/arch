import { DEFAULT_ENTOURAGE, vec3, type ElementId } from "@grafita/core";
import type { FigureCard } from "@grafita/views";
import {
  Group,
  Mesh,
  PerspectiveCamera,
  Plane,
  type Color,
  type InstancedBufferGeometry,
  type ShaderMaterial,
} from "three";
import { describe, expect, it } from "vitest";
import { ANGLES, shareOf } from "./card-shader.ts";
import {
  addFigures,
  clipFigures,
  disposeFigures,
  lookingDown,
  recolourFigures,
  selectFigures,
} from "./figure-cards.ts";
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

  const cardMeshes = (group: Group) =>
    group.children.filter((c): c is Mesh => c.userData["cards"] !== undefined);

  it("draws only the angles the camera asks for", () => {
    const group = built();
    const counts = (height: number): number[] => {
      const camera = new PerspectiveCamera();
      camera.up.set(0, 1, 0);
      camera.position.set(0, -1000, height);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      return cardMeshes(group).map((mesh) => {
        (mesh.onBeforeRender as (...args: unknown[]) => void)(null, null, camera);
        return (mesh.geometry as InstancedBufferGeometry).instanceCount;
      });
    };
    // From the ground the palm (two of them) and the person show their side alone.
    expect(counts(0).sort((a, b) => a - b)).toEqual([0, 0, 0, 1, 2]);
    // From straight above, the drawings seen from the top.
    expect(counts(100_000).sort((a, b) => a - b)).toEqual([0, 0, 0, 1, 2]);
    expect(counts(100_000)).not.toEqual(counts(0));
  });

  it("takes another ink and the cut plane without being built again", () => {
    const group = built();
    const [mesh] = cardMeshes(group) as [Mesh];
    const material = mesh.material as ShaderMaterial;
    const before = material.uniforms["uTones"]?.value as Color[];
    recolourFigures(group, undefined);
    expect(material.uniforms["uTones"]?.value).toBe(before);
    recolourFigures(group, styleLook("monochrome").tones?.figures);
    const after = material.uniforms["uTones"]?.value as Color[];
    expect(after.map((c) => c.getHex())).not.toEqual(before.map((c) => c.getHex()));
    const depth = mesh.customDepthMaterial as ShaderMaterial;
    clipFigures(group, [new Plane()]);
    expect(depth.clippingPlanes).toHaveLength(1);
    clipFigures(group, null);
    expect(depth.clippingPlanes).toBeNull();
  });

  it("draws nothing in a style without figures", () => {
    const group = new Group();
    addFigures(group, cards, undefined);
    addFigures(group, [], styleLook("garden").tones?.figures);
    expect(group.children).toHaveLength(0);
  });
});
