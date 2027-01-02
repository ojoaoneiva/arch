/**
 * Setting a light down on the 3D view (M11.6): on a ceiling it hangs there, on a wall it faces
 * the room, and on a floor or the ground it stands at its symbol's own height.
 */
import { addElement, DEVICE, newElementId, type Element } from "@grafita/core";
import { deviceHeight, lightingSymbol } from "../tools/bim/device-tool.ts";
import { workLevel, type SpaceParts } from "./space-parts.ts";
import { levelHeight } from "./space-place.ts";
import type { SpaceEvent } from "./space-types.ts";

/** How upright a surface's normal must be to count as a floor or a ceiling. */
const LEVEL = 0.7;

export interface SpaceLight {
  readonly active: () => boolean;
  readonly click: (event: SpaceEvent) => boolean;
}

export const createSpaceLight = (parts: SpaceParts): SpaceLight => {
  const symbol = (): string | undefined => {
    const { toolId, defaults } = parts.store.get();
    return lightingSymbol(toolId, defaults);
  };
  return {
    active: () => symbol() !== undefined,
    click: ({ hit }) => {
      const chosen = symbol();
      if (chosen === undefined || hit === undefined) return false;
      const levelId = hit.level ?? workLevel(parts);
      const { point, normal } = hit;
      const base = levelHeight(parts.setup.document.model(), levelId, parts.scene().explode);
      const standing = normal.z > LEVEL;
      const wall = Math.abs(normal.z) <= LEVEL;
      const element: Element = {
        id: newElementId(),
        kind: DEVICE,
        levelId,
        props: {
          system: "lighting",
          symbol: chosen,
          position: { x: point.x, y: point.y },
          rotation: wall ? Math.atan2(normal.y, normal.x) : 0,
          height: Math.round(point.z - base) + (standing ? deviceHeight(chosen, "lighting") : 0),
          circuit: "",
          note: "",
        },
      };
      parts.driver.apply({ ...parts.store.get().step, command: addElement(element) });
      return true;
    },
  };
};
