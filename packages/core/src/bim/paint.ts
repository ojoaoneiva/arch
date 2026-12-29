/**
 * Materials painted on faces (M10.12, ADR-069). A room keeps exceptions per wall (the wall's id
 * and its material), a wall one material per side for what no room covers (the facade), and other
 * elements one `finish` for the whole piece. Every field is optional: older files have none.
 */
import { z } from "zod";
import type { ElementId } from "../ids.ts";
import type { Element } from "../model/model.ts";
import { plainText } from "../views/view-schemas.ts";

type Props = Readonly<Record<string, unknown>>;
export type WallMaterials = Readonly<Record<ElementId, string>>;

/** A finish of the library, of the content catalogue or of the project (`asset:<uuid>`). */
export const materialIdSchema = plainText(48).pipe(z.string().min(1));
/** Walls one room can hold a material of its own for. */
export const ROOM_MAX_WALL_MATERIALS = 1_000;

export const wallMaterialsSchema = z
  .record(
    z.uuid().transform((v) => v as ElementId),
    materialIdSchema,
  )
  .refine((walls) => Object.keys(walls).length <= ROOM_MAX_WALL_MATERIALS);

/** Kinds painted as one piece, through their `finish` prop. */
export const FINISHED_KINDS: ReadonlySet<string> = new Set([
  "slab",
  "floor",
  "ceiling",
  "column",
  "foundation",
  "furniture",
  "door",
  "window",
]);

const paintOf = (props: Props): WallMaterials | undefined =>
  props["wallMaterials"] as WallMaterials | undefined;

/** `props` with the wall exceptions mapped by `keep` (undefined drops one); same props if none. */
const mapPaint = (props: Props, keep: (id: ElementId) => ElementId | undefined): Props => {
  const paint = paintOf(props);
  if (paint === undefined) return props;
  const entries = Object.entries(paint).flatMap(([id, material]) => {
    const kept = keep(id as ElementId);
    return kept === undefined ? [] : [[kept, material] as const];
  });
  const rest = Object.fromEntries(Object.entries(props).filter(([key]) => key !== "wallMaterials"));
  return entries.length === 0 ? rest : { ...rest, wallMaterials: Object.fromEntries(entries) };
};

/** The rooms that hold paint for a wall in `removed`, without it. */
export const withoutWallPaint = (
  elements: Iterable<Element>,
  removed: ReadonlySet<ElementId>,
): readonly Element[] => {
  const out: Element[] = [];
  for (const element of elements) {
    const paint = paintOf(element.props);
    if (paint === undefined || !Object.keys(paint).some((id) => removed.has(id as ElementId)))
      continue;
    out.push({
      ...element,
      props: mapPaint(element.props, (id) => (removed.has(id) ? undefined : id)),
    });
  }
  return out;
};

/**
 * The props of a copy made together with others (`renamed`: original id to copy id): a door goes
 * to its wall's copy, and a room's paint follows the copied walls and forgets the rest.
 */
export const renamedProps = (props: Props, renamed: ReadonlyMap<ElementId, ElementId>): Props => {
  const host = renamed.get(props["hostId"] as ElementId);
  const hosted = host === undefined ? props : { ...props, hostId: host };
  return mapPaint(hosted, (id) => renamed.get(id));
};
