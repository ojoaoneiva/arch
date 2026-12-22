/** A block insert draws its definition's parts through the insert's matrix. */
import { BLOCK_INSERT, blockMatrix, type BlockInsertProps } from "@grafita/core";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { transformPrimitive } from "../primitives/transform-primitive.ts";

export const blockInsertPlan: PlanRepresentation = {
  kind: BLOCK_INSERT,
  draw: (element, scope) => {
    const props = element.props as unknown as BlockInsertProps;
    const block = scope.model.blocks.get(props.blockId);
    if (block === undefined) return [];
    const m = blockMatrix(props);
    return block.parts.flatMap((part) =>
      scope.drawPart(part, element.id).map((p) => transformPrimitive(p, m)),
    );
  },
};
