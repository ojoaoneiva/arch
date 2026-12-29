/**
 * Properties of what the active tool will insert (M5B, design boards "Ferramenta Parede",
 * "Porta", "Mobiliário"): a click on Parede shows the next wall's type, height and alignment
 * before anything is drawn. The fields are those of the element itself, built on a prototype
 * made from the session defaults; an edit changes the defaults, not the model. Registered by
 * tool id (rule 4); tools without an entry show nothing here.
 */
import {
  DEFAULT_DOOR,
  DEFAULT_WALL_OPENING,
  DEFAULT_WINDOW,
  WALL_OPENING,
  newElementId,
  type Element,
  type LevelId,
  type Model,
  type TypeId,
  type WallAlignment,
} from "@grafita/core";
import { FINISH_MATERIALS, JOINERY_PRESETS, TECHNICAL_SYMBOLS } from "@grafita/views";
import { materialEntry } from "@grafita/content";
import { materialOptions } from "./library-fields.ts";
import type { BimDefaults, MaterialSurface } from "../tools/bim/bim-defaults.ts";
import { elementFields } from "./element-fields.ts";
import type { Field } from "./field.ts";
import { laidOut } from "./field-layout.ts";
import { PLACED } from "../tools/bim/placed-specs.ts";

export interface ToolPanel {
  readonly titleKey: string;
  readonly fields: readonly Field[];
}

type Change = (d: BimDefaults, key: string, value: string) => Partial<BimDefaults> | undefined;

interface ToolSpec {
  readonly kind: string;
  readonly props: (d: BimDefaults) => Readonly<Record<string, unknown>>;
  readonly keys: readonly string[];
  readonly change: Change;
  readonly titleKey?: (d: BimDefaults) => string;
  /** Fields not taken from the element (the joinery preset). */
  readonly fields?: (d: BimDefaults, model: Model) => readonly Field[];
  /** Every field of the element is a default (the V1 tools). */
  readonly allKeys?: true;
}

const asNumber = (value: string): number | undefined => {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Numbers stay numbers; choices stay text. */
const valueOf = (
  key: string,
  value: string,
  numbers: readonly string[],
): number | string | undefined => (numbers.includes(key) ? asNumber(value) : value);

const opening =
  (which: "door" | "window", numbers: readonly string[]): Change =>
  (d, key, value) => {
    const parsed = valueOf(key, value, numbers);
    return parsed === undefined ? undefined : { [which]: { ...d[which], [key]: parsed } };
  };

const WALL_CHANGES: Readonly<Record<string, (value: string) => Partial<BimDefaults> | undefined>> =
  {
    typeId: (value) => ({ wallTypeId: value as TypeId }),
    height: (value) => {
      const height = asNumber(value);
      return height === undefined ? undefined : { wallHeight: height };
    },
    alignment: (value) => ({ wallAlignment: value as WallAlignment }),
  };

const presetField = (d: BimDefaults): Field => ({
  key: "preset",
  labelKey: "properties.preset",
  kind: "select",
  value: d.joinery,
  options: JOINERY_PRESETS.map((p) => ({
    value: p.id,
    label: `joinery.preset.${p.id}`,
    group: `joinery.groups.${p.group}`,
  })),
});

/** Every technical symbol, in blocks by system like the furniture list (M5B.16). */
const symbolField = (d: BimDefaults): Field => ({
  key: "symbol",
  labelKey: "properties.symbol",
  kind: "select",
  value: d.symbol,
  options: TECHNICAL_SYMBOLS.map((s) => ({
    value: s.id,
    label: `symbol.${s.id}`,
    group: `symbols.group.${s.system}`,
  })),
});

const device = (system: "electrical" | "lighting"): ToolSpec => ({
  kind: "device",
  props: (d) => ({
    system,
    symbol: system === "lighting" ? d.lightingSymbol : d.electricalSymbol,
    height: 0,
  }),
  keys: ["symbol"],
  change: (_d, key, value) => {
    if (key !== "symbol") return undefined;
    return system === "lighting" ? { lightingSymbol: value } : { electricalSymbol: value };
  },
});

/** A V1 tool (M5): its element's fields, kept per tool in `defaults.placed`. */
const placedSpec = (
  toolId: string,
  kind: string,
  base: Readonly<Record<string, unknown>>,
): ToolSpec => ({
  kind,
  props: (d) => ({ ...base, ...d.placed[toolId] }),
  keys: [],
  allKeys: true,
  change: (d, key, value) => {
    const number = Number(value.replace(",", "."));
    const parsed = typeof base[key] === "number" ? number : value;
    if (typeof parsed === "number" && !Number.isFinite(parsed)) return undefined;
    return { placed: { ...d.placed, [toolId]: { ...d.placed[toolId], [key]: parsed } } };
  },
});

const PLACED_TOOLS: Readonly<Record<string, ToolSpec>> = Object.fromEntries([
  ...Object.entries(PLACED).map(([id, spec]): [string, ToolSpec] => [
    id,
    placedSpec(id, spec.kind, spec.props),
  ]),
  ["opening", placedSpec("opening", WALL_OPENING, DEFAULT_WALL_OPENING)] as [string, ToolSpec],
]);

const TOOLS: Readonly<Record<string, ToolSpec>> = {
  ...PLACED_TOOLS,
  wall: {
    kind: "wall",
    props: (d) => ({
      typeId: d.wallTypeId,
      height: d.wallHeight,
      baseOffset: 0,
      alignment: d.wallAlignment,
      start: { x: 0, y: 0 },
      end: { x: 1000, y: 0 },
    }),
    keys: ["typeId", "height", "alignment"],
    change: (_d, key, value) => WALL_CHANGES[key]?.(value),
  },
  door: {
    kind: "door",
    props: (d) => ({ ...DEFAULT_DOOR, ...d.door }),
    keys: ["width", "height", "operation"],
    change: opening("door", ["width", "height"]),
  },
  window: {
    kind: "window",
    props: (d) => ({ ...DEFAULT_WINDOW, ...d.window }),
    keys: ["width", "height", "sill", "operation", "leaves"],
    change: opening("window", ["width", "height", "sill", "leaves"]),
  },
  furniture: {
    kind: "furniture",
    props: (d) => ({ family: d.family, params: {}, elevation: 0 }),
    keys: ["family"],
    change: (_d, key, value) => (key === "family" ? { family: value } : undefined),
    titleKey: (d) => `furniture.${d.family}`,
  },
  cabinet: {
    kind: "joinery",
    props: () => ({}),
    keys: [],
    change: (_d, key, value) => (key === "preset" ? { joinery: value } : undefined),
    titleKey: (d) => `joinery.preset.${d.joinery}`,
    fields: (d) => [presetField(d)],
  },
  outlet: device("electrical"),
  luminaire: device("lighting"),
  symbols: {
    kind: "device",
    props: () => ({}),
    keys: [],
    change: (_d, key, value) => (key === "symbol" ? { symbol: value } : undefined),
    titleKey: (d) => `symbol.${d.symbol}`,
    fields: (d) => [symbolField(d)],
  },
  materials: {
    kind: "room",
    props: () => ({}),
    keys: [],
    change: (_d, key, value) => materialChange(key, value),
    titleKey: (d) => materialTitle(d.material),
    fields: (d, model) => [
      {
        key: "finish",
        labelKey: "properties.material",
        kind: "select",
        value: d.material,
        options: materialOptions(model),
      },
      {
        key: "surface",
        labelKey: "library.surface",
        kind: "select",
        value: d.materialSurface,
        options: SURFACES.map((s) => ({ value: s, label: `library.surfaces.${s}` })),
      },
    ],
  },
};

const SURFACES: readonly MaterialSurface[] = ["auto", "floor", "wall", "ceiling"];

/** A finish's name, a library material's, or the tool's for a project's own material. */
const materialTitle = (id: string): string => {
  if (FINISH_MATERIALS.some((m) => m.id === id)) return `materials.${id}`;
  return materialEntry(id) === undefined ? "toolbar.materials" : `content:${id}`;
};

/** Materiais (M5B.21, M8): which material, and on which surface. */
const materialChange = (key: string, value: string): Partial<BimDefaults> | undefined => {
  if (key === "finish") return { material: value };
  const surface = SURFACES.find((s) => s === value);
  return key === "surface" && surface !== undefined ? { materialSurface: surface } : undefined;
};

const prototype = (spec: ToolSpec, d: BimDefaults, levelId: LevelId): Element => ({
  id: newElementId(),
  kind: spec.kind,
  levelId,
  props: spec.props(d),
});

/** What Properties shows while `toolId` is active; undefined for tools that insert no element. */
export const toolPanel = (
  toolId: string | undefined,
  model: Model,
  defaults: BimDefaults,
  levelId: LevelId,
): ToolPanel | undefined => {
  const spec = toolId === undefined ? undefined : TOOLS[toolId];
  if (spec === undefined || toolId === undefined) return undefined;
  const own = spec.fields?.(defaults, model) ?? [];
  const taken =
    spec.keys.length === 0 && spec.allKeys !== true
      ? []
      : elementFields(model, prototype(spec, defaults, levelId)).filter(
          (f) => spec.allKeys === true || spec.keys.includes(f.key),
        );
  return {
    titleKey: spec.titleKey?.(defaults) ?? `toolbar.${toolId}`,
    fields: laidOut(spec.kind, [...own, ...taken]),
  };
};

/** The defaults after an edit in the tool's panel; undefined when the value is not valid. */
export const toolChange = (
  toolId: string | undefined,
  defaults: BimDefaults,
  key: string,
  value: string,
): Partial<BimDefaults> | undefined =>
  toolId === undefined ? undefined : TOOLS[toolId]?.change(defaults, key, value);
