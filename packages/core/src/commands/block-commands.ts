/**
 * Blocks (M1.4): a block definition is a named drawing in its own coordinates; a block-insert
 * element places it with a position, rotation and scale. Creating a block from a selection
 * moves the selected elements into the definition (relative to the base point) and puts one
 * insert in their place, in a single undo step.
 */
import type { Vec2 } from "../vector.ts";
import { newBlockId, newElementId, type BlockId, type ElementId, type LevelId } from "../ids.ts";
import {
  withEntry,
  withoutEntry,
  type BlockDefinition,
  type BlockPart,
  type Element,
} from "../model/model.ts";
import { blockSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { translation } from "../transform2.ts";
import { BLOCK_INSERT, blockMatrix, type BlockInsertProps } from "../elements/block-insert.ts";
import { addElements, removeElements } from "./bulk-element-commands.ts";
import { emptyChanges } from "./changes.ts";
import type { Command, CommandContext } from "./command.ts";
import { addElement } from "./element-commands.ts";
import { transaction } from "./transaction.ts";

export const putBlock = (block: BlockDefinition): Command => ({
  type: "block.put",
  apply: (model) => {
    const parsed = blockSchema.safeParse(block);
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    const before = model.blocks.get(block.id);
    return ok({
      model: { ...model, blocks: withEntry(model.blocks, block.id, parsed.data) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeBlock(block.id) : putBlock(before),
    });
  },
});

export const removeBlock = (id: BlockId): Command => ({
  type: "block.remove",
  apply: (model) => {
    const existing = model.blocks.get(id);
    if (existing === undefined) return err({ code: "block-not-found", id });
    for (const element of model.elements.values()) {
      if (element.kind === BLOCK_INSERT && element.props["blockId"] === id) {
        return err({ code: "block-in-use", id });
      }
    }
    return ok({
      model: { ...model, blocks: withoutEntry(model.blocks, id) },
      changes: emptyChanges(),
      inverse: putBlock(existing),
    });
  },
});

export const insertBlock = (
  levelId: LevelId,
  props: BlockInsertProps,
  id: ElementId = newElementId(),
): Command => addElement({ id, kind: BLOCK_INSERT, levelId, props: { ...props } });

/** The parts of `elements`, moved so that `base` becomes the block origin. */
const partsAround = (
  elements: readonly Element[],
  base: Vec2,
  context: CommandContext,
): BlockPart[] | undefined => {
  const parts: BlockPart[] = [];
  const toOrigin = translation({ x: -base.x, y: -base.y });
  for (const element of elements) {
    const moved = context.registry.transform(element.kind, element.props, toOrigin);
    if (!moved.ok) return undefined;
    parts.push({ kind: element.kind, props: moved.value });
  }
  return parts;
};

export interface CreateBlock {
  readonly name: string;
  readonly ids: readonly ElementId[];
  readonly base: Vec2;
  readonly levelId: LevelId;
}

/** Turns the elements into a block and one insert at the base point. */
export const createBlock = (
  request: CreateBlock,
  blockId: BlockId = newBlockId(),
  insertId: ElementId = newElementId(),
): Command => ({
  type: "block.create",
  apply: (model, context) => {
    const elements = request.ids.flatMap((id) => model.elements.get(id) ?? []);
    if (elements.length !== request.ids.length || elements.length === 0) {
      return err({ code: "element-not-found", id: request.ids[0] ?? "" });
    }
    const parts = partsAround(elements, request.base, context);
    if (parts === undefined) return err({ code: "not-movable", kind: elements[0]?.kind ?? "" });
    const props: BlockInsertProps = {
      blockId,
      position: request.base,
      rotation: 0,
      scale: 1,
      mirrored: false,
    };
    return transaction("create-block", [
      putBlock({ id: blockId, name: request.name, parts }),
      removeElements(request.ids),
      insertBlock(request.levelId, props, insertId),
    ]).apply(model, context);
  },
});

/** Replaces each insert by copies of its block's parts, placed where it shows them. */
export const explodeInserts = (
  ids: readonly ElementId[],
  newId: () => ElementId = newElementId,
): Command => ({
  type: "block.explode",
  apply: (model, context) => {
    const placed: Element[] = [];
    for (const id of ids) {
      const insert = model.elements.get(id);
      const props = insert?.props as unknown as BlockInsertProps | undefined;
      const block = props === undefined ? undefined : model.blocks.get(props.blockId);
      if (insert === undefined || insert.kind !== BLOCK_INSERT || block === undefined) {
        return err({ code: "block-not-found", id });
      }
      const m = blockMatrix(props as BlockInsertProps);
      for (const part of block.parts) {
        const moved = context.registry.transform(part.kind, part.props, m);
        if (!moved.ok) return moved;
        placed.push({ ...insert, id: newId(), kind: part.kind, props: moved.value });
      }
    }
    return transaction("explode-block", [removeElements(ids), addElements(placed)]).apply(
      model,
      context,
    );
  },
});
