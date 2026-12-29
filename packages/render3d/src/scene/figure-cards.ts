/**
 * The plants and people of a view as instanced flat drawings (M10.26, M10.27): one mesh for
 * each drawing and angle, holding every place it stands at. The plants keep their stand-in
 * volume, unseen, to be hit by a click; a person gets a plain box for the same.
 */
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  type Camera,
  type Group,
  type InstancedBufferGeometry,
  type Object3D,
  type Plane,
} from "three";
import type { ElementId } from "@grafita/core";
import { cardDrawing, type FigureCard } from "@grafita/views";
import {
  clipCards,
  createCardMaterials,
  recolourCards,
  setShare,
  type CardMaterials,
} from "./card-material.ts";
import { ANGLES, shareOf, type CardAngle } from "./card-shader.ts";
import { cardGeometry } from "./card-geometry.ts";
import type { FigureLook } from "./style-look.ts";

/** What a card mesh keeps for the passes that draw, tint and cut it. */
interface CardData {
  readonly materials: CardMaterials;
  readonly sources: readonly ElementId[];
}

const dataOf = (object: Object3D): CardData | undefined =>
  object.userData["cards"] as CardData | undefined;

/** Degrees the camera looks down by. */
export const lookingDown = (camera: Camera): number => {
  const e = camera.matrixWorld.elements;
  const back = Math.min(1, Math.max(-1, e[10] / Math.hypot(e[8], e[9], e[10])));
  return (Math.asin(back) * 180) / Math.PI;
};

interface Turned {
  readonly geometry: InstancedBufferGeometry;
  readonly materials: CardMaterials;
  readonly angle: CardAngle;
  readonly person: boolean;
  readonly count: number;
}

/** Shows this drawing as much as the camera's angle asks, or skips it. */
const turnTo = ({ geometry, materials, angle, person, count }: Turned, camera: Camera): void => {
  const degrees = lookingDown(camera);
  const share = shareOf(angle, degrees, person);
  const before = ANGLES.slice(0, ANGLES.indexOf(angle));
  const from = before.reduce((sum, a) => sum + shareOf(a, degrees, person), 0);
  setShare(materials, share, from);
  Object.assign(geometry, { instanceCount: share > 0 ? count : 0 });
};

const cardMeshOf = (
  cards: readonly FigureCard[],
  angle: CardAngle,
  look: FigureLook,
): Mesh | undefined => {
  const kind = cards[0]?.figure;
  if (kind === undefined) return undefined;
  const person = kind.kind === "person";
  const figure = person && angle === "iso" ? undefined : cardDrawing(kind, angle);
  const side = cardDrawing(kind, "side");
  if (figure === undefined || side === undefined) return undefined;
  const geometry = cardGeometry(figure, cards, side);
  const materials = createCardMaterials(look, angle, person);
  const mesh = new Mesh(geometry, materials.color);
  const turned = { geometry, materials, angle, person, count: cards.length };
  const data: CardData = { materials, sources: cards.map((c) => c.source) };
  Object.assign(mesh.userData, { pickThrough: true, open: true, cards: data });
  Object.assign(mesh.userData, { surfaceMaterial: materials.surface });
  return Object.assign(mesh, {
    frustumCulled: false,
    castShadow: true,
    customDepthMaterial: materials.depth,
    onBeforeRender: (_renderer: unknown, _scene: unknown, camera: Camera) => {
      turnTo(turned, camera);
    },
    onBeforeShadow: (...[, , , sun]: [unknown, unknown, unknown, Camera, ...unknown[]]) => {
      turnTo(turned, sun);
    },
  });
};

/** What a click on a person hits: a box around it, never drawn. */
const clickBox = (card: FigureCard): Mesh => {
  const { base, scale } = card;
  const [across, tall] = [520 * scale, 1720 * scale];
  const mesh = new Mesh(new BoxGeometry(across, across, tall), new MeshBasicMaterial());
  mesh.position.set(base.x, base.y, base.z + tall / 2);
  mesh.updateMatrixWorld();
  Object.assign(mesh.userData, { source: card.source, open: true });
  return Object.assign(mesh, { visible: false });
};

const keyOf = ({ figure }: FigureCard): string =>
  figure.kind === "plant" ? `${figure.model}:${String(figure.variant)}` : `person:${figure.figure}`;

const grouped = (cards: readonly FigureCard[]): readonly (readonly FigureCard[])[] => {
  const groups = new Map<string, FigureCard[]>();
  for (const card of cards) {
    const known = groups.get(keyOf(card));
    if (known === undefined) groups.set(keyOf(card), [card]);
    else known.push(card);
  }
  return [...groups.values()];
};

/** Puts the figures in the scene and hides the volumes they stand for. */
export const addFigures = (
  objects: Group,
  cards: readonly FigureCard[],
  look: FigureLook | undefined,
): void => {
  if (look === undefined || cards.length === 0) return;
  const drawn = new Set(cards.map((c) => c.source));
  for (const child of objects.children)
    if (drawn.has(child.userData["source"] as ElementId)) Object.assign(child, { visible: false });
  const meshes = grouped(cards).flatMap((group) =>
    ANGLES.map((angle) => cardMeshOf(group, angle, look)),
  );
  objects.add(
    ...meshes.filter((m) => m !== undefined),
    ...cards.filter((c) => c.figure.kind === "person").map(clickBox),
  );
};

export const selectFigures = (objects: Group, ids: ReadonlySet<ElementId>): void => {
  for (const child of objects.children) {
    const data = dataOf(child);
    if (data === undefined || !(child instanceof Mesh)) continue;
    const look = (child as Mesh).geometry.getAttribute("aLook");
    data.sources.forEach((source, i) => look.setY(i, ids.has(source) ? 1 : 0));
    Object.assign(look, { needsUpdate: true });
  }
};

export const recolourFigures = (objects: Group, look: FigureLook | undefined): void => {
  if (look === undefined) return;
  for (const child of objects.children) {
    const data = dataOf(child);
    if (data !== undefined) recolourCards(data.materials, look);
  }
};

/** The colour is cut with every other material of the scene; its two companions here. */
export const clipFigures = (objects: Group, planes: readonly Plane[] | null): void => {
  for (const child of objects.children) {
    const data = dataOf(child);
    if (data !== undefined) clipCards(data.materials, planes);
  }
};

export const disposeFigures = (objects: Group): void => {
  for (const child of objects.children) {
    const data = dataOf(child);
    data?.materials.surface.dispose();
    data?.materials.depth.dispose();
  }
};
