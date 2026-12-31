/** The materials of the flat plants and people (see card-shader.ts), one set per style. */
import { Color, DoubleSide, ShaderMaterial, type Plane } from "three";
import { PLANT_FAMILIES } from "@grafita/views";
import type { FigureLook } from "./style-look.ts";
import {
  CARD_DEPTH_FRAGMENT,
  CARD_FRAGMENT,
  CARD_SURFACE_FRAGMENT,
  CARD_VERTEX,
  type CardAngle,
} from "./card-shader.ts";
import { TONE_COUNT } from "./card-geometry.ts";
import { SELECTED_ID, SELECTION_COLOR } from "./selection-ids.ts";

/** The surface ids of plants and people: the edge pass gives them no outline of a building. */
export const PLANT_ID = 12;
export const PERSON_ID = 13;

const tonesOf = (look: FigureLook): Color[] =>
  [...PLANT_FAMILIES.flatMap((family) => look.plants[family]), look.person].map(
    (hex) => new Color(hex),
  );

export interface CardMaterials {
  readonly color: ShaderMaterial;
  readonly surface: ShaderMaterial;
  readonly depth: ShaderMaterial;
}

export const createCardMaterials = (
  look: FigureLook,
  angle: CardAngle,
  person: boolean,
): CardMaterials => {
  // The three share these, so one change of angle reaches them all.
  const shared = {
    uFromAbove: { value: angle === "top" ? 1 : 0 },
    uPicture: { value: angle === "iso" ? 1 : 0 },
    uWalks: { value: person ? 1 : 0 },
    uShare: { value: 1 },
    uFrom: { value: 0 },
  };
  const common = { vertexShader: CARD_VERTEX, side: DoubleSide, clipping: true };
  return {
    color: new ShaderMaterial({
      ...common,
      fragmentShader: CARD_FRAGMENT(TONE_COUNT),
      uniforms: {
        ...shared,
        uTones: { value: tonesOf(look) },
        uAccent: { value: new Color(SELECTION_COLOR) },
      },
    }),
    surface: new ShaderMaterial({
      ...common,
      fragmentShader: CARD_SURFACE_FRAGMENT,
      uniforms: {
        ...shared,
        uId: { value: person ? PERSON_ID : PLANT_ID },
        uSelectedId: { value: SELECTED_ID },
      },
    }),
    depth: new ShaderMaterial({
      ...common,
      fragmentShader: CARD_DEPTH_FRAGMENT,
      uniforms: { ...shared },
    }),
  };
};

export const setShare = ({ color }: CardMaterials, share: number, from: number): void => {
  Object.assign(color.uniforms["uShare"] ?? {}, { value: share });
  Object.assign(color.uniforms["uFrom"] ?? {}, { value: from });
};

export const recolourCards = ({ color }: CardMaterials, look: FigureLook): void => {
  Object.assign(color.uniforms["uTones"] ?? {}, { value: tonesOf(look) });
};

export const clipCards = (
  { surface, depth }: CardMaterials,
  planes: readonly Plane[] | null,
): void => {
  for (const material of [surface, depth])
    Object.assign(material, { clippingPlanes: planes === null ? null : [...planes] });
};
