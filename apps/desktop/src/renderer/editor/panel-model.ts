/**
 * What the layer and selection panels show, computed from the model and the selection. Pure,
 * so it is tested without React; the panels only render it.
 */
import {
  BLOCK_INSERT,
  vec2,
  type BlockId,
  type ElementId,
  type LayerId,
  type Model,
  type Vec2,
} from "@grafita/core";
import { segmentsOf, type DrawingPrimitive } from "@grafita/views";

export interface LayerSummary {
  readonly id: LayerId | undefined;
  readonly name: string;
  readonly visible: boolean;
  readonly locked: boolean;
  readonly current: boolean;
}

/** The default layer first (named by the caller), then the model's layers by name. */
export const layerSummaries = (
  model: Model,
  current: LayerId | undefined,
  defaultName: string,
): LayerSummary[] => [
  {
    id: undefined,
    name: defaultName,
    visible: true,
    locked: false,
    current: current === undefined,
  },
  ...[...model.layers.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((layer) => ({ ...layer, current: layer.id === current })),
];

export interface BlockSummary {
  readonly id: BlockId;
  readonly name: string;
  readonly uses: number;
}

export const blockSummaries = (model: Model): BlockSummary[] =>
  [...model.blocks.values()].map((block) => ({
    id: block.id,
    name: block.name,
    uses: [...model.elements.values()].filter(
      (e) => e.kind === BLOCK_INSERT && e.props["blockId"] === block.id,
    ).length,
  }));

export interface SelectionSummary {
  readonly count: number;
  /** Common layer, or null when the selected elements are on different layers. */
  readonly layerId: LayerId | undefined | null;
  readonly grouped: boolean;
  readonly inserts: readonly ElementId[];
}

export const selectionSummary = (
  model: Model,
  selection: ReadonlySet<ElementId>,
): SelectionSummary => {
  const elements = [...selection].flatMap((id) => model.elements.get(id) ?? []);
  const layers = new Set(elements.map((e) => e.layerId));
  return {
    count: elements.length,
    layerId: layers.size === 1 ? [...layers][0] : null,
    grouped: elements.some((e) => e.groupId !== undefined),
    inserts: elements.filter((e) => e.kind === BLOCK_INSERT).map((e) => e.id),
  };
};

/** Lower-left corner of what the selection draws: the base point of a new block. */
export const selectionCorner = (
  primitives: readonly DrawingPrimitive[],
  selection: ReadonlySet<ElementId>,
): Vec2 | undefined => {
  const points = primitives
    .filter((p) => selection.has(p.source))
    .flatMap((p) => (p.kind === "text" ? [p.position] : segmentsOf(p).flatMap(([a, b]) => [a, b])));
  if (points.length === 0) return undefined;
  return vec2(Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y)));
};

/** "Camada 3": the first free number for a new name. */
export const nextNumber = (names: Iterable<string>, name: (n: number) => string): string => {
  const taken = new Set(names);
  let n = 1;
  while (taken.has(name(n))) n += 1;
  return name(n);
};
