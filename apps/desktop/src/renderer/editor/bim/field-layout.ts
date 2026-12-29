/**
 * Where each property goes in the panel (design board "Propriedades dos principais elementos"):
 * the type or family as a card on top, then sections (Geometria, Dimensões, Abertura...), with
 * the unit inside the input. One table by field key, so the field builders stay as they are.
 */
import type { Field } from "./field.ts";

const MM = "mm";

/** Section of each field key; module fields of a joinery run get one section per module. */
const SECTIONS: Readonly<Record<string, string>> = {
  thickness: "geometry",
  alignment: "geometry",
  length: "geometry",
  "start.x": "position",
  "start.y": "position",
  "end.x": "position",
  "end.y": "position",
  baseOffset: "constraints",
  width: "dimensions",
  depth: "dimensions",
  sill: "dimensions",
  operation: "opening",
  side: "opening",
  hinge: "opening",
  leaves: "opening",
  elevation: "position",
  offset: "position",
  name: "identification",
  number: "identification",
  note: "identification",
  floorLevel: "levels",
  ceilingHeight: "levels",
  ceilingFinish: "levels",
  circuit: "installation",
  voltage: "installation",
  material: "material",
  back: "construction",
  plinth: "construction",
  drawerHeight: "construction",
  modules: "modules",
  wetArea: "finishes",
  floorMaterial: "finishes",
  wallMaterial: "finishes",
  phase: "phase",
  shape: "geometry",
  turn: "geometry",
  risers: "geometry",
  riserHeight: "geometry",
  tread: "geometry",
  rise: "geometry",
  interval: "geometry",
  setback: "constraints",
  cover: "finishes",
  top: "constraints",
};

/** Kinds whose height is a size (doors, furniture) rather than the wall's geometry. */
const HEIGHT_SECTION: Readonly<Record<string, string>> = {
  wall: "geometry",
  device: "installation",
};

const PICKERS: ReadonlySet<string> = new Set(["typeId", "family", "symbol", "preset", "finish"]);

/** Keys measured in millimetres (furniture sizes live under params). */
const MILLIMETRES: ReadonlySet<string> = new Set([
  "thickness",
  "baseOffset",
  "width",
  "depth",
  "sill",
  "height",
  "elevation",
  "offset",
  "floorLevel",
  "ceilingHeight",
  "back",
  "plinth",
  "drawerHeight",
  "length",
  "diameter",
  "seatWidth",
  "x",
  "y",
  "top",
  "riserHeight",
  "tread",
  "rise",
  "interval",
  "setback",
]);

const lastPart = (key: string): string => key.split(".").at(-1) ?? key;

const sectionOf = (kind: string, field: Field): Pick<Field, "section" | "sectionValues"> => {
  if (field.key.startsWith("finishes.")) return { section: "finishes" };
  const module = /^modules\.(\d+)\./.exec(field.key);
  if (module !== null)
    return { section: "module", sectionValues: { n: String(Number(module[1]) + 1) } };
  if (field.key.startsWith("params.")) return { section: "dimensions" };
  if (field.key === "height") return { section: HEIGHT_SECTION[kind] ?? "dimensions" };
  return { section: SECTIONS[field.key] ?? "general" };
};

/** The field with its section, unit and card; fields already laid out keep what they have. */
export const laidOut = (kind: string, fields: readonly Field[]): Field[] =>
  fields.map((field) => {
    if (PICKERS.has(field.key) && field.kind === "select") return { ...field, picker: true };
    const unit = field.kind === "number" && MILLIMETRES.has(lastPart(field.key)) ? MM : undefined;
    return {
      ...sectionOf(kind, field),
      ...(unit === undefined ? {} : { unit }),
      ...field,
    };
  });
