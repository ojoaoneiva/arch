/** Insert block: each click places the block at the clicked point (rotate or mirror it after). */
import {
  BLOCK_INSERT,
  insertBlock,
  type BlockId,
  type BlockInsertProps,
  type Vec2,
} from "@grafita/core";
import { scopeAt } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext } from "./tool.ts";

export const INSERT_BLOCK_HINT = "hint.insertBlock";

const props = (blockId: BlockId, position: Vec2): BlockInsertProps => ({
  blockId,
  position,
  rotation: 0,
  scale: 1,
  mirrored: false,
});

const preview = (context: ToolContext, blockId: BlockId, at: Vec2) =>
  context.plans.draw(
    {
      id: PREVIEW_SOURCE,
      kind: BLOCK_INSERT,
      levelId: context.levelId,
      props: { ...props(blockId, at) },
    },
    scopeAt(context.model, context.plans, 0),
  );

export const createInsertBlockTool = (blockId: BlockId): Tool => ({
  start: () => hintOnly(INSERT_BLOCK_HINT),
  pointerDown: (context, point) => ({
    ...hintOnly(INSERT_BLOCK_HINT),
    command: insertBlock(context.levelId, props(blockId, point)),
  }),
  pointerMove: (context, point) => ({
    ...hintOnly(INSERT_BLOCK_HINT),
    preview: preview(context, blockId, point),
  }),
});
