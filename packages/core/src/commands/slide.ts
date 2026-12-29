/**
 * An opening moved without its wall slides along it (M10.8): the point it stood on is moved, and
 * the nearest place on the wall's axis is where it goes, kept whole between the wall's ends.
 */
import type { ElementId } from "../ids.ts";
import type { Element, Model } from "../model/model.ts";
import { applyAffine, type Affine2 } from "../transform2.ts";
import type { WallProps } from "../bim/wall.ts";

/** The opening's position after `m`, or undefined when it moves with its host (or has none). */
export const slidPosition = (
  model: Model,
  element: Element,
  m: Affine2,
  moving: ReadonlySet<ElementId>,
): number | undefined => {
  const hostId = element.props["hostId"] as ElementId | undefined;
  const host = hostId === undefined ? undefined : model.elements.get(hostId);
  if (host === undefined || moving.has(host.id)) return undefined;
  const { start, end } = host.props as unknown as WallProps;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const dir = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };
  const position = Number(element.props["position"]);
  const moved = applyAffine(m, { x: start.x + dir.x * position, y: start.y + dir.y * position });
  const along = (moved.x - start.x) * dir.x + (moved.y - start.y) * dir.y;
  const half = Math.min(Number(element.props["width"]), length) / 2;
  return Math.min(Math.max(along, half), length - half);
};
