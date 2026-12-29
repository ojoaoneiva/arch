/**
 * Properties of what the content library brings (M8, ADR-062): the materials a room can take
 * (the finishes of M5B.21, the library's PBR materials by category, and the project's imported
 * ones by their own names) and a library object's model, variant, scale, height and seed.
 */
import { importedAsset, type Element, type Model } from "@grafita/core";
import { libraryEntries, modelEntry, type CatalogModel } from "@grafita/content";
import { FINISH_MATERIALS, type MaterialGroup } from "@grafita/views";
import type { Field, FieldOption } from "./field.ts";
import { numberField, textField } from "./field-builders.ts";

const libraryMaterials = (): FieldOption[] =>
  libraryEntries().flatMap((e) =>
    e.kind === "material"
      ? [{ value: e.id, label: `content:${e.id}`, group: `library.categories.${e.category}` }]
      : [],
  );

const projectMaterials = (model: Model | undefined): FieldOption[] =>
  (model?.project.materials ?? []).map((m) => ({
    value: `asset:${m.color}`,
    label: m.name,
    literal: true,
    group: "library.projectMaterials",
  }));

/**
 * The finishes in blocks (Pisos, Paredes), then the library's materials by category, then the
 * project's own; `group` keeps only that block of the finishes.
 */
export const materialOptions = (model?: Model, group?: MaterialGroup): FieldOption[] => [
  ...FINISH_MATERIALS.filter((m) => group === undefined || m.group === group).map((m) => ({
    value: m.id,
    label: `materials.${m.id}`,
    group: `materials.group.${m.group}`,
  })),
  ...libraryMaterials(),
  ...projectMaterials(model),
];

/**
 * What may cover a terrain (M9): the default lawn, the library's ground covers (lawns, moss),
 * then its other materials (gravel, stone, paving) and the project's own.
 */
export const coverField = (model: Model, e: Element): Field => {
  const all = [...libraryMaterials(), ...projectMaterials(model)];
  const covers = all.filter((o) => o.group === "library.categories.ground-cover");
  return {
    key: "cover",
    labelKey: "properties.cover",
    kind: "select",
    value: typeof e.props["cover"] === "string" ? e.props["cover"] : "",
    options: [
      { value: "", label: "properties.coverLawn" },
      ...covers,
      ...all.filter((o) => !covers.includes(o)),
    ],
  };
};

const modelOptions = (): FieldOption[] =>
  libraryEntries().flatMap((e) =>
    e.kind === "model"
      ? [{ value: e.id, label: `content:${e.id}`, group: `library.categories.${e.category}` }]
      : [],
  );

const variantField = (e: Element, entry: CatalogModel): Field => ({
  key: "variant",
  labelKey: "library.variant",
  kind: "select",
  value: String(Number(e.props["variant"] ?? 0)),
  options: entry.variants.map((_, i) => ({
    value: String(i),
    label: String(i + 1),
    literal: true,
  })),
  update: (value) => ({ ...e.props, variant: Number(value) }),
});

const modelField = (e: Element): Field => ({
  key: "model",
  labelKey: "library.model",
  kind: "select",
  value: String(e.props["model"]),
  options: modelOptions(),
  picker: true,
  // Another model starts at its first variant.
  update: (value) => ({ ...e.props, model: value, variant: 0 }),
});

/** A library object: its model and variant (catalog) or its name (imported), then placement. */
export const libraryObjectFields = (_model: Model, e: Element): Field[] => {
  const id = String(e.props["model"]);
  const entry = modelEntry(id);
  const own =
    importedAsset(id) !== undefined || entry === undefined
      ? [textField(e, "name")]
      : [modelField(e), ...(entry.variants.length > 1 ? [variantField(e, entry)] : [])];
  return [...own, numberField(e, "scale"), numberField(e, "elevation"), numberField(e, "seed")];
};
