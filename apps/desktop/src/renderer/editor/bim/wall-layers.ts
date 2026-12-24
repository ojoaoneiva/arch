/**
 * The wall's composition in Properties (board "Parede com camadas e esquadrias configuráveis"):
 * editing layers in the selection makes a composition of the wall's own, a copy of its type's
 * (rule 1). "Salvar como tipo" turns it into a new type and "Voltar ao tipo" drops it. The
 * core cannot be removed (rule 3); the total thickness is the sum of the layers, and editing
 * the total changes the core (rule 5). Pure: the panel renders it, commands do the rest.
 */
import {
  coreLayer,
  LAYER_FILLS,
  LAYER_ROLES,
  newTypeId,
  putType,
  setElementProps,
  transaction,
  WALL_MATERIALS,
  WALL_MAX_LAYERS,
  type Command,
  type Element,
  type LayerFill,
  type LayerRole,
  type Model,
  type TypeId,
  type WallLayer,
  type WallMaterial,
  type WallTypeProps,
} from "@grafita/core";

export interface Composition {
  readonly layers: readonly WallLayer[];
  /** The wall has layers of its own ("Personalizada"). */
  readonly custom: boolean;
  readonly core: number;
  readonly total: number;
}

const typeLayers = (model: Model, wall: Element): readonly WallLayer[] | undefined =>
  (model.types.get(wall.props["typeId"] as TypeId)?.props as WallTypeProps | undefined)?.layers;

export const compositionOf = (model: Model, wall: Element): Composition | undefined => {
  const own = wall.props["layers"] as readonly WallLayer[] | undefined;
  const layers = own ?? typeLayers(model, wall);
  if (layers === undefined || layers.length === 0) return undefined;
  return {
    layers,
    custom: own !== undefined,
    core: coreLayer(layers),
    total: layers.reduce((sum, layer) => sum + layer.thickness, 0),
  };
};

/** The wall takes `layers` as its own composition. */
export const layersCommand = (wall: Element, layers: readonly WallLayer[]): Command =>
  setElementProps(wall.id, { ...wall.props, layers });

export type LayerPatch = Partial<
  Pick<WallLayer, "material" | "thickness" | "role" | "name" | "fill">
>;

const isRole = (v: string): v is LayerRole => (LAYER_ROLES as readonly string[]).includes(v);
const isFill = (v: string): v is LayerFill => (LAYER_FILLS as readonly string[]).includes(v);
const isMaterial = (v: string): v is WallMaterial =>
  (WALL_MATERIALS as readonly string[]).includes(v);

const thicknessPatch = (raw: string): LayerPatch | undefined => {
  const value = Number(raw.replace(",", "."));
  return value > 0 && value <= 5000 ? { thickness: value } : undefined;
};

const PATCHES: Readonly<Record<string, (raw: string) => LayerPatch | undefined>> = {
  thickness: thicknessPatch,
  name: (raw) => ({ name: raw.trim().slice(0, 40) }),
  role: (raw) => (isRole(raw) ? { role: raw } : undefined),
  fill: (raw) => (isFill(raw) ? { fill: raw } : undefined),
  material: (raw) => (isMaterial(raw) ? { material: raw } : undefined),
};

/** A field of the layer editor as a patch; undefined when the value is not valid. */
export const layerPatch = (key: string, raw: string): LayerPatch | undefined => PATCHES[key]?.(raw);

/** The layers with one changed; the core stays the only core. */
export const editLayer = (
  layers: readonly WallLayer[],
  index: number,
  patch: LayerPatch,
): WallLayer[] =>
  layers.map((layer, i) => {
    if (i === index) return { ...layer, ...patch };
    return patch.role === "core" && layer.role === "core" ? { ...layer, role: "finish" } : layer;
  });

/** A 20 mm finish after `index`; none past the limit. */
export const addLayer = (layers: readonly WallLayer[], index: number): WallLayer[] | undefined =>
  layers.length >= WALL_MAX_LAYERS
    ? undefined
    : [
        ...layers.slice(0, index + 1),
        { material: "plaster", thickness: 20, role: "finish" },
        ...layers.slice(index + 1),
      ];

/** Without layer `index`; the core is kept. */
export const removeLayer = (
  layers: readonly WallLayer[],
  index: number,
): WallLayer[] | undefined =>
  index === coreLayer(layers) || layers.length < 2
    ? undefined
    : layers.filter((_, i) => i !== index);

/** Layer `index` one place towards the left face (−1) or the right one (+1). */
export const moveLayer = (
  layers: readonly WallLayer[],
  index: number,
  delta: -1 | 1,
): WallLayer[] | undefined => {
  const to = index + delta;
  const [moving, other] = [layers[index], layers[to]];
  if (moving === undefined || other === undefined) return undefined;
  const out = [...layers];
  out[index] = other;
  out[to] = moving;
  return out;
};

/** A new total thickness: the core takes the difference. */
export const withTotal = (layers: readonly WallLayer[], total: number): WallLayer[] | undefined => {
  const core = coreLayer(layers);
  const others = layers.reduce((sum, l, i) => (i === core ? sum : sum + l.thickness), 0);
  const thickness = total - others;
  return thickness > 0 ? editLayer(layers, core, { thickness }) : undefined;
};

/** "Salvar como tipo": a new type with the wall's layers, given to the wall. */
export const saveAsType = (model: Model, wall: Element, name: string): Command | undefined => {
  const own = wall.props["layers"] as readonly WallLayer[] | undefined;
  const trimmed = name.trim();
  if (own === undefined || trimmed === "") return undefined;
  const id = newTypeId();
  const props: Record<string, unknown> = { ...wall.props, typeId: id };
  delete props["layers"];
  return transaction("save-wall-type", [
    putType({ id, kind: "wall", name: trimmed, props: { layers: own } }),
    setElementProps(wall.id, props),
  ]);
};

/** "Voltar ao tipo": the wall's own layers dropped. */
export const backToType = (wall: Element): Command | undefined => {
  if (wall.props["layers"] === undefined) return undefined;
  const props: Record<string, unknown> = { ...wall.props };
  delete props["layers"];
  return setElementProps(wall.id, props);
};
