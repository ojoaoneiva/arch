/** The patches of a drawing as triangles, and the places of all that share it (M10.26). */
import { InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute } from "three";
import { triangulate } from "@grafita/geometry";
import { PLANT_FAMILIES, type Figure, type FigureCard, type FigurePatch } from "@grafita/views";

/** The people's one tone comes after the plants'. */
export const PERSON_TONE = PLANT_FAMILIES.length * 4;
export const TONE_COUNT = PERSON_TONE + 1;

const toneOf = ({ family, step }: FigurePatch): number =>
  family === "person" ? PERSON_TONE : PLANT_FAMILIES.indexOf(family) * 4 + step;

export interface CardMesh {
  readonly positions: readonly number[];
  /** Tone and order from the back, per vertex. */
  readonly tones: readonly number[];
  readonly indices: readonly number[];
}

export const cardMesh = (figure: Figure): CardMesh => {
  const positions: number[] = [];
  const tones: number[] = [];
  const indices: number[] = [];
  figure.forEach((patch, order) => {
    for (const [ring = [], ...holes] of patch.shapes) {
      const first = positions.length / 3;
      for (const p of [ring, ...holes].flat()) {
        positions.push(p.x, p.y, 0);
        tones.push(toneOf(patch), order);
      }
      for (const i of triangulate(ring, holes)) indices.push(first + i);
    }
  });
  return { positions, tones, indices };
};

/** Neighbours of one species differ a little in lightness: ±4%, by their seed. */
const shadeOf = (seed: number): number => 1 + 0.04 * Math.sin(seed * 12.9898);

const topOf = (figure: Figure): number =>
  Math.max(0, ...figure.flatMap((p) => p.shapes.flatMap(([ring = []]) => ring.map((q) => q.y))));

/** `side` gives the height at which the drawing from above lies. */
export const cardGeometry = (
  figure: Figure,
  cards: readonly FigureCard[],
  side: Figure,
): InstancedBufferGeometry => {
  const { positions, tones, indices } = cardMesh(figure);
  const lies = topOf(side) * (2 / 3);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aTone", new Float32BufferAttribute(tones, 2));
  geometry.setIndex([...indices]);
  const each = (of: (card: FigureCard) => readonly number[], size: number) =>
    new InstancedBufferAttribute(new Float32Array(cards.flatMap(of)), size);
  geometry.setAttribute(
    "aBase",
    each(({ base }) => [base.x, base.y, base.z], 3),
  );
  geometry.setAttribute(
    "aTurn",
    each((c) => [c.rotation, c.mirrored ? -c.scale : c.scale, lies * c.scale], 3),
  );
  geometry.setAttribute(
    "aLook",
    each(({ seed }) => [shadeOf(seed), 0, seed % 2 === 1 ? -1 : 1], 3),
  );
  geometry.instanceCount = cards.length;
  return geometry;
};
