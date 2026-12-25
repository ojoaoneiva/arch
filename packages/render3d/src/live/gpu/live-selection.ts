/// <reference lib="dom" />
/**
 * The selection in the live view (M7.3, as M5C.3 in the working view): the selected elements'
 * solids drawn again over themselves in a translucent blue, pushed slightly towards the camera
 * so they never fight the surface they cover.
 */
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial } from "three";
import type { ElementId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { sceneGeometry } from "../../realistic/realistic-geometry.ts";
import { SELECTION_COLOR } from "../../scene/selection-look.ts";
import { joined } from "../solid-batches.ts";

export interface LiveSelection {
  readonly mesh: Mesh;
  readonly show: (solids: readonly Solid[], ids: ReadonlySet<ElementId>) => void;
  readonly dispose: () => void;
}

export const liveSelection = (): LiveSelection => {
  const material = new MeshBasicMaterial({
    color: SELECTION_COLOR,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.renderOrder = 10;
  return {
    mesh,
    show: (solids, ids) => {
      mesh.geometry.dispose();
      const parts = solids.filter((s) => ids.has(s.source)).map((s) => sceneGeometry(s.mesh));
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(joined(parts).positions, 3));
      mesh.geometry = geometry;
      mesh.visible = parts.length > 0;
    },
    dispose: () => {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
};
