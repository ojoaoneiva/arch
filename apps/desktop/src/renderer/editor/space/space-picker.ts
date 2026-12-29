/** Selecionar on the 3D view (M10.6, M10.10): elements, blocks, entering and leaving them. */
import { FLOOR, ROOM, TERRAIN, type ElementId } from "@grafita/core";
import { SELECT_HINT } from "../tools/select-tool.ts";
import { closedFloor, groupOf, leaving } from "./blocks.ts";
import { clickSelection } from "./click-selection.ts";
import { SPACE_HINTS, type SpaceParts } from "./space-parts.ts";
import type { SpaceEvent, SpaceHover } from "./space-types.ts";

/** Ground under everything: outlining it under the cursor would only flicker (M10.4). */
const PLAIN_KINDS: ReadonlySet<string> = new Set([ROOM, FLOOR, TERRAIN]);

const closedAt = ({ setup, store }: SpaceParts, { hit }: SpaceEvent) =>
  hit === undefined
    ? undefined
    : closedFloor(setup.document.model(), store.get().space.blocks, hit);

const select = ({ driver, store }: SpaceParts, ids: readonly ElementId[]): void => {
  const { step, space } = store.get();
  const hintKey = space.blocks.level === undefined ? SELECT_HINT : SPACE_HINTS.inside;
  driver.apply({ ...step, hintKey, selection: new Set(ids) });
};

export const leaveBlock = (parts: SpaceParts): boolean => {
  const { blocks } = parts.store.get().space;
  const next = leaving(blocks);
  // An isolated level is left by showing the others, not by a click.
  const held = parts.scene().isolated !== undefined && blocks.group === undefined;
  if (next === blocks || held) return false;
  parts.show({ blocks: next });
  select(parts, []);
  return true;
};

const pickBlock = (parts: SpaceParts, picked: SpaceHover["level"]): void => {
  parts.show({ blocks: { ...parts.store.get().space.blocks, picked } });
  select(parts, []);
  parts.hint(SPACE_HINTS.enter);
  parts.driver.publish();
};

export const pickAt = (parts: SpaceParts, event: SpaceEvent): void => {
  const { hit, shift } = event;
  const closed = closedAt(parts, event);
  if (closed !== undefined) {
    pickBlock(parts, closed);
    return;
  }
  if (hit === undefined && !shift && leaveBlock(parts)) return;
  const { space, selection } = parts.store.get();
  if (space.blocks.picked !== undefined)
    parts.show({ blocks: { ...space.blocks, picked: undefined } });
  select(parts, clickSelection(selection, hit?.source, shift));
};

/** Two clicks enter the pavimento tipo; then two on a group, that group (Selecionar only). */
export const enterAt = (parts: SpaceParts, event: SpaceEvent, floorsOnly: boolean): void => {
  const closed = closedAt(parts, event);
  if (closed !== undefined) {
    parts.show({ blocks: { level: closed }, hover: undefined });
    select(parts, []);
    return;
  }
  if (event.hit === undefined || floorsOnly) return;
  const { source } = event.hit;
  const { blocks } = parts.store.get().space;
  const group = groupOf(parts.setup.document.model(), source);
  if (group === undefined || group === blocks.group) return;
  parts.show({ blocks: { level: blocks.level, group } });
  select(parts, [source]);
};

export const hoverAt = (parts: SpaceParts, event: SpaceEvent): SpaceHover | undefined => {
  const closed = closedAt(parts, event);
  if (closed !== undefined) return { id: undefined, level: closed };
  const { hit } = event;
  if (hit === undefined) return undefined;
  const kind = parts.setup.document.model().elements.get(hit.source)?.kind ?? "";
  return PLAIN_KINDS.has(kind) ? undefined : { id: hit.source, level: hit.level };
};

/** Whether the pointer is on something selected, which a drag moves. */
export const onSelected = (parts: SpaceParts, event: SpaceEvent): boolean =>
  event.hit !== undefined &&
  parts.store.get().selection.has(event.hit.source) &&
  closedAt(parts, event) === undefined;
