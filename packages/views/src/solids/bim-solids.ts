/**
 * Solids of the building elements (M2.7). Walls are their joined outline extruded; an opening
 * leaves the wall below its sill and above its head, so no 3D boolean is needed (doc 05: cuts
 * by decomposition, no Manifold in the renderer's CSP). Windows add a glass pane and their frame
 * (window-frame-solids.ts), doors a leaf.
 */
import {
  CEILING,
  DOOR,
  FLOOR,
  FURNITURE,
  SLAB,
  WALL,
  WALL_OPENING,
  WINDOW,
  type Element,
  type FurnitureProps,
  type Model,
  type SurfaceProps,
  type WindowProps,
} from "@grafita/core";
import {
  clipBand,
  differenceRings,
  extrude,
  extrudeOutline,
  mergeMeshes,
  type Mesh,
} from "@grafita/geometry";
import { furnitureParts } from "../furniture/furniture-plan.ts";
import { JOINERY_SOLIDS } from "../joinery/joinery-model.ts";
import { OBJECT3D_SOLIDS } from "../object3d/object3d-model.ts";
import { LUMINAIRE_SOLIDS } from "../lighting/luminaire-solids.ts";
import { LIBRARY_OBJECT_SOLIDS } from "../library/library-object-model.ts";
import { solidSpans, wallInfo, wallPoint, type WallInfo } from "../bim/wall-model.ts";
import type { Solid, SolidRepresentation } from "./solids.ts";
import { POOL_SOLIDS } from "../pool/pool-model.ts";
import { poolHoles } from "../pool/pool-parts.ts";
import { STRUCTURE_SOLIDS } from "../structure/structure-model.ts";
import { TERRAIN_SOLIDS } from "../terrain/terrain-model.ts";
import { CIRCULATION_SOLIDS } from "../circulation/circulation-model.ts";
import { RAILING_SOLIDS } from "../circulation/railing-model.ts";
import { ELEVATOR_SOLIDS } from "../circulation/elevator-model.ts";
import { parapetStrips } from "../bim/parapet.ts";
import { ROOM_SOLIDS } from "./room-finish-solids.ts";
import { wallPaintSolids } from "./wall-skins.ts";
import { windowFrame } from "./window-frame-solids.ts";

const band = (info: WallInfo, from: number, to: number): readonly { x: number; y: number }[] =>
  clipBand(info.shape.outline, { origin: info.props.start, dir: info.dir, from, to });

/** How far the pieces around an opening overlap the piers, in millimetres. */
const OVERLAP = 1;

const sillOf = (opening: Element): number => {
  const sill = (opening.props as Partial<WindowProps>).sill;
  return typeof sill === "number" ? sill : 0;
};

const wallMesh = (info: WallInfo): Mesh => {
  const z0 = info.props.baseOffset;
  const z1 = z0 + info.props.height;
  const solid = solidSpans(info).map((span) => extrude(band(info, span.from, span.to), z0, z1));
  const around = info.openings.flatMap(({ element, span }) => {
    // The pieces above and below an opening reach 1 mm into the piers beside it: where they
    // only touched, the corners of one piece fell on the middle of the other's edge, and the
    // GPU left one-pixel cracks there (dotted lines in the 3D view, M5C.4).
    const ring = band(info, span.from - OVERLAP, span.to + OVERLAP);
    const sill = z0 + sillOf(element);
    const head = sill + Number(element.props["height"]);
    return [extrude(ring, z0, sill), extrude(ring, Math.min(head, z1), z1)];
  });
  return mergeMeshes([...solid, ...around]);
};

/** A thin panel across the opening, `depth` thick, centred `offset` mm left of the axis. */
const panel = (
  info: WallInfo,
  span: { from: number; to: number },
  offset: number,
  depth: number,
) => [
  wallPoint(info, span.from, offset - depth / 2),
  wallPoint(info, span.to, offset - depth / 2),
  wallPoint(info, span.to, offset + depth / 2),
  wallPoint(info, span.from, offset + depth / 2),
];

const openingSolids = (element: Element, model: Model): readonly Solid[] => {
  const host = model.elements.get(String(element.props["hostId"]) as Element["id"]);
  const info = host === undefined ? undefined : wallInfo(model, host);
  const opening = info?.openings.find((o) => o.element.id === element.id);
  if (info === undefined || opening === undefined) return [];
  const sill = info.props.baseOffset + sillOf(element);
  const top = sill + Number(element.props["height"]);
  const middle = (info.left - info.right) / 2;
  const isWindow = element.kind === WINDOW;
  const ring = panel(info, opening.span, middle, isWindow ? 10 : 40);
  const material = isWindow ? "glass" : "frame";
  const pane: Solid = { source: element.id, mesh: extrude(ring, sill, top), material };
  if (!isWindow) return [pane];
  const props = element.props as unknown as WindowProps;
  const frame = windowFrame({ info, span: opening.span, sill, top }, props);
  return [pane, { source: element.id, mesh: mergeMeshes(frame), material: "frame" }];
};

const surfaceSolids =
  (material: "slab" | "floor" | "ceiling", below: boolean) =>
  (element: Element, model: Model): readonly Solid[] => {
    const s = element.props as unknown as SurfaceProps;
    const [z0, z1] = below
      ? [s.offset - s.thickness, s.offset]
      : [s.offset, s.offset + s.thickness];
    // A pool opens what it crosses (M11.12).
    const holes = poolHoles(model, element.levelId, [z0, z1]).map((ring) => [ring]);
    const outline = holes.length === 0 ? [[s.boundary]] : differenceRings(s.boundary, holes);
    const slab: Solid = { source: element.id, mesh: extrudeOutline(outline, z0, z1), material };
    const strips = parapetStrips(s).map((ring) =>
      extrude(ring, s.offset, s.offset + (s.parapet ?? 0)),
    );
    if (strips.length === 0) return [slab];
    return [slab, { source: element.id, mesh: mergeMeshes(strips), material: "wall" }];
  };

const furnitureSolids = (element: Element): readonly Solid[] => {
  const props = element.props as unknown as FurnitureProps;
  const meshes = furnitureParts(props)
    .filter((part) => part.dashed !== true && part.planOnly !== true)
    .map((part) => extrude(part.ring, props.elevation + part.z0, props.elevation + part.z1));
  if (meshes.length === 0) return [];
  return [{ source: element.id, mesh: mergeMeshes(meshes), material: "furniture" }];
};

const wallSolids = (element: Element, model: Model): readonly Solid[] => {
  const info = wallInfo(model, element);
  if (info === undefined) return [];
  const body: Solid = { source: element.id, mesh: wallMesh(info), material: "wall" };
  return [body, ...wallPaintSolids(element, model)];
};

export const BIM_SOLIDS: readonly SolidRepresentation[] = [
  { kind: WALL, solids: wallSolids },
  { kind: DOOR, solids: openingSolids },
  { kind: WINDOW, solids: openingSolids },
  { kind: WALL_OPENING, solids: () => [] },
  { kind: SLAB, solids: surfaceSolids("slab", true) },
  { kind: FLOOR, solids: surfaceSolids("floor", true) },
  { kind: CEILING, solids: surfaceSolids("ceiling", false) },
  { kind: FURNITURE, solids: furnitureSolids },
  JOINERY_SOLIDS,
  ROOM_SOLIDS,
  OBJECT3D_SOLIDS,
  ...STRUCTURE_SOLIDS,
  ELEVATOR_SOLIDS,
  ...TERRAIN_SOLIDS,
  POOL_SOLIDS,
  ...CIRCULATION_SOLIDS,
  ...RAILING_SOLIDS,
  LIBRARY_OBJECT_SOLIDS,
  LUMINAIRE_SOLIDS,
];
