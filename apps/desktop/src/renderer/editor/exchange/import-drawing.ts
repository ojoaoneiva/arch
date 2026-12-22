/**
 * Turns an imported drawing (DXF, M1.6) into one undoable command: the layers it uses (reusing
 * layers of the same name) and its elements on the current level. The drawing came from a
 * hostile file, so it is validated again here and every body goes through the element
 * registry; bodies the registry refuses are counted as skipped, never added.
 */
import {
  addElements,
  BLOCK_INSERT,
  IMAGE,
  createDefinitionRegistry,
  newElementId,
  newLayerId,
  putLayer,
  transaction,
  PLAN_ELEMENT_DEFINITIONS,
  type Command,
  type Element,
  type LayerId,
  type LevelId,
  type Model,
} from "@grafita/core";
import { importedDrawingSchema, type ImportedDrawing } from "@grafita/interop";

/** Kinds that point at other project data (assets, blocks) cannot come from a drawing. */
const REFUSED_KINDS: ReadonlySet<string> = new Set([IMAGE, BLOCK_INSERT]);

/** DXF's default layer: its bodies stay without a layer here. */
const DEFAULT_DXF_LAYER = "0";

const registry = createDefinitionRegistry(PLAN_ELEMENT_DEFINITIONS);

export interface ImportPlan {
  /** Undefined when nothing could be added. */
  readonly command: Command | undefined;
  readonly added: number;
  readonly skipped: number;
  readonly truncated: boolean;
}

interface Layers {
  readonly commands: Command[];
  readonly idOf: (name: string | undefined) => LayerId | undefined;
}

const layersFor = (model: Model): Layers => {
  const byName = new Map([...model.layers.values()].map((layer) => [layer.name, layer.id]));
  const commands: Command[] = [];
  const idOf = (name: string | undefined): LayerId | undefined => {
    if (name === undefined || name === DEFAULT_DXF_LAYER) return undefined;
    const known = byName.get(name);
    if (known !== undefined) return known;
    const id = newLayerId();
    byName.set(name, id);
    commands.push(putLayer({ id, name, visible: true, locked: false }));
    return id;
  };
  return { commands, idOf };
};

const elementsOf = (drawing: ImportedDrawing, levelId: LevelId, layers: Layers): Element[] => {
  if (!registry.ok) return [];
  const elements: Element[] = [];
  for (const body of drawing.bodies) {
    if (REFUSED_KINDS.has(body.kind)) continue;
    const props = registry.value.validate(body.kind, body.props);
    if (!props.ok) continue;
    const layerId = layers.idOf(body.layer);
    const element = { id: newElementId(), kind: body.kind, levelId, props: props.value };
    elements.push(layerId === undefined ? element : { ...element, layerId });
  }
  return elements;
};

export const planImport = (
  model: Model,
  levelId: LevelId,
  raw: unknown,
): ImportPlan | undefined => {
  const drawing = importedDrawingSchema.safeParse(raw);
  if (!drawing.success) return undefined;
  const layers = layersFor(model);
  const elements = elementsOf(drawing.data, levelId, layers);
  const skippedTypes = Object.values(drawing.data.skipped).reduce((sum, n) => sum + n, 0);
  return {
    command:
      elements.length === 0
        ? undefined
        : transaction("import-dxf", [...layers.commands, addElements(elements)]),
    added: elements.length,
    skipped: skippedTypes + drawing.data.bodies.length - elements.length,
    truncated: drawing.data.truncated,
  };
};
