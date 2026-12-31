export {
  LIBRARY_SECTIONS,
  MATERIAL_CATEGORIES,
  MODEL_CATEGORIES,
  SECTION_OF,
  catalogSchema,
  entrySchema,
  type AssetSource,
  type Catalog,
  type CatalogEntry,
  type CatalogMaterial,
  type CatalogModel,
  type LibrarySection,
  type MapFile,
  type MaterialCategory,
  type ModelCategory,
  type ModelVariant,
} from "./catalog-schema.ts";
export { DAYLIGHT_SKIES, type DaylightSky } from "./daylight.ts";
export {
  indexCatalog,
  libraryEntries,
  libraryEntry,
  materialEntry,
  modelEntry,
} from "./catalog.ts";
export {
  categoriesIn,
  folded,
  searchLibrary,
  sectionOf,
  type LibraryCategory,
  type LibraryQuery,
} from "./search.ts";
export {
  plantFigure,
  type FigureAngle,
  type FigureBand,
  type FigureFamily,
  type PlantFigure,
} from "./figures.ts";
