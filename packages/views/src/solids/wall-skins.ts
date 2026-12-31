/**
 * Paint on wall faces in 3D (M10.12): a skin 2 mm thick that stands 1 mm off the face, so the two
 * never share a plane (no flicker). An opening leaves its hole: the skin goes on below its sill
 * and above its head, as the wall does.
 */
import { WALL, type Element, type ElementId, type Model, type WallProps } from "@grafita/core";
import { extrude, mergeMeshes, type Interval, type Mesh } from "@grafita/geometry";
import { finishMaterial, surfaceOf, type FinishMaterial } from "../bim/finish-materials.ts";
import { paintedByRooms, wallSides, type FaceStretch } from "../bim/wall-faces.ts";
import { wallInfo, wallPoint, type HostedOpening, type WallInfo } from "../bim/wall-model.ts";
import { subtract } from "../bim/wall-plan.ts";
import type { Solid } from "./solids.ts";

const GAP = 1;
const THICK = 2;

/** Bottom and top of an opening above the level. */
export const openingHeights = (wall: WallInfo, { element }: HostedOpening): Interval => {
  const sill = wall.props.baseOffset + Number(element.props["sill"] ?? 0);
  return { from: sill, to: sill + Number(element.props["height"]) };
};

/** The openings the stretch crosses, cut to it. */
const crossed = (
  face: FaceStretch,
): { readonly opening: HostedOpening; readonly span: Interval }[] =>
  face.wall.openings.flatMap((opening) => {
    const span = {
      from: Math.max(opening.span.from, face.from),
      to: Math.min(opening.span.to, face.to),
    };
    return span.to > span.from ? [{ opening, span }] : [];
  });

const strip = ({ wall, side, offset }: FaceStretch, along: Interval, z: Interval): Mesh => {
  const out = side === "left" ? 1 : -1;
  const [near, far] = [offset + out * GAP, offset + out * (GAP + THICK)];
  const ring = [
    wallPoint(wall, along.from, near),
    wallPoint(wall, along.to, near),
    wallPoint(wall, along.to, far),
    wallPoint(wall, along.from, far),
  ];
  return extrude(ring, z.from, z.to);
};

const stripsOf = (face: FaceStretch, z: Interval): Mesh[] => {
  const openings = crossed(face);
  const solid = subtract(
    face,
    openings.map((o) => o.span),
  ).map((along) => strip(face, along, z));
  const around = openings.flatMap(({ opening, span }) => {
    const hole = openingHeights(face.wall, opening);
    return [
      strip(face, span, { from: z.from, to: Math.min(hole.from, z.to) }),
      strip(face, span, { from: Math.max(hole.to, z.from), to: z.to }),
    ];
  });
  return [...solid, ...around];
};

/** The skin of `material` on one stretch of a wall's face, belonging to `source`. */
export const wallSkin = (
  source: ElementId,
  face: FaceStretch,
  z: Interval,
  material: FinishMaterial,
): Solid[] => {
  const mesh = mergeMeshes(stripsOf(face, z));
  if (mesh.indices.length === 0) return [];
  return [
    {
      source,
      mesh,
      material: "wall",
      color: material.color,
      finish: surfaceOf(material),
      pickThrough: true,
      skin: true,
      covers: face.wall.element.id,
    },
  ];
};

/** The paint of the wall's own two sides, where no room paints them. */
export const wallPaintSolids = (element: Element, model: Model): readonly Solid[] => {
  const props = element.props as unknown as WallProps;
  if (element.kind !== WALL || (props.leftMaterial ?? props.rightMaterial) === undefined) return [];
  const wall = wallInfo(model, element);
  if (wall === undefined) return [];
  const z = { from: props.baseOffset, to: props.baseOffset + props.height };
  return wallSides(wall).flatMap((face) => {
    const id = face.side === "left" ? props.leftMaterial : props.rightMaterial;
    const material = finishMaterial(id, model.project);
    if (material === undefined) return [];
    return subtract(face, paintedByRooms(model, wall, face.side)).flatMap((part) =>
      wallSkin(element.id, { ...face, ...part }, z, material),
    );
  });
};
