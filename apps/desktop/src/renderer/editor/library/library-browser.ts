/**
 * The library panel's state and what it shows (M8, ADR-062): which tab, category, text and
 * favourites filter the entries; the favourites kept on this machine (localStorage, like the
 * language, never sent anywhere); and the facts shown for the chosen entry: where it came
 * from, its licence and authors, its size, triangles and maps. Plain data; the panel renders it.
 */
import {
  categoriesIn,
  libraryEntries,
  searchLibrary,
  type CatalogEntry,
  type LibraryCategory,
  type LibrarySection,
} from "@grafita/content";

export interface LibraryFilter {
  readonly section: LibrarySection;
  readonly category: LibraryCategory | undefined;
  readonly text: string;
  readonly favouritesOnly: boolean;
}

export const INITIAL_FILTER: LibraryFilter = {
  section: "vegetation",
  category: undefined,
  text: "",
  favouritesOnly: false,
};

const FAVOURITES_KEY = "grafita.library.favourites";
const FAVOURITES_MAX = 500;
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;

/** The favourites kept on this machine; none when nothing valid is stored. */
export const storedFavourites = (
  storage: Pick<Storage, "getItem"> | undefined,
): ReadonlySet<string> => {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(FAVOURITES_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return new Set();
    const ids = parsed.filter((v): v is string => typeof v === "string" && ID.test(v));
    return new Set(ids.slice(0, FAVOURITES_MAX));
  } catch {
    return new Set();
  }
};

export const storeFavourites = (
  storage: Pick<Storage, "setItem"> | undefined,
  favourites: ReadonlySet<string>,
): void => {
  try {
    storage?.setItem(FAVOURITES_KEY, JSON.stringify([...favourites].slice(0, FAVOURITES_MAX)));
  } catch {
    // A preference that cannot be kept is only lost for the next start.
  }
};

export const toggled = (favourites: ReadonlySet<string>, id: string): ReadonlySet<string> => {
  const next = new Set(favourites);
  if (!next.delete(id)) next.add(id);
  return next;
};

/** The entries the panel lists for a filter, names in the interface language. */
export const browse = (
  filter: LibraryFilter,
  favourites: ReadonlySet<string>,
  nameOf: (id: string) => string,
): CatalogEntry[] =>
  searchLibrary(
    libraryEntries(),
    {
      section: filter.section,
      category: filter.category,
      text: filter.text,
      only: filter.favouritesOnly ? favourites : undefined,
    },
    nameOf,
  );

export const sectionCategories = (section: LibrarySection): LibraryCategory[] =>
  categoriesIn(libraryEntries(), section);

/** One line of the details: an i18n label and its value, or the key of a translated value. */
export interface DetailLine {
  readonly labelKey: string;
  readonly value: string;
  /** The value is itself an i18n key. */
  readonly translated?: true;
}

/** Licences as i18n key segments (a key cannot hold the dot of "CC0-1.0"). */
const LICENSE_KEY = { "CC0-1.0": "cc0", own: "own", MIT: "mit" } as const;

const MIB = 1024 * 1024;
const size = (bytes: number): string =>
  bytes >= MIB ? `${(bytes / MIB).toFixed(1)} MB` : `${String(Math.ceil(bytes / 1024))} KB`;

const metres = (mm: number): string => (mm / 1000).toFixed(2);

const modelLines = (entry: Extract<CatalogEntry, { kind: "model" }>, variant: number) => {
  const chosen = entry.variants[Math.min(variant, entry.variants.length - 1)];
  if (chosen === undefined) return [];
  const [w, d, h] = chosen.size;
  return [
    { labelKey: "library.details.size", value: `${metres(w)} × ${metres(d)} × ${metres(h)} m` },
    { labelKey: "library.details.triangles", value: chosen.triangles.join(" / ") },
    { labelKey: "library.details.variants", value: String(entry.variants.length) },
    { labelKey: "library.details.file", value: size(entry.bytes) },
  ];
};

const materialLines = (entry: Extract<CatalogEntry, { kind: "material" }>): DetailLine[] => {
  const maps = Object.entries(entry.maps)
    .filter(([, map]) => map !== undefined)
    .map(([name]) => name);
  return [
    {
      labelKey: "library.details.tile",
      value: `${String(entry.size[0])} × ${String(entry.size[1])} m`,
    },
    { labelKey: "library.details.maps", value: maps.length === 0 ? "—" : maps.join(", ") },
    { labelKey: "library.details.file", value: size(entry.bytes) },
  ];
};

const ownLines = (entry: CatalogEntry, variant: number): DetailLine[] => {
  if (entry.kind === "model") return modelLines(entry, variant);
  return entry.kind === "material" ? materialLines(entry) : [];
};

/** What the panel says of an entry, its source first. */
export const detailsOf = (entry: CatalogEntry, variant = 0): DetailLine[] => {
  const { source } = entry;
  const own = ownLines(entry, variant);
  return [
    {
      labelKey: "library.details.source",
      value: `library.source.${source.name}`,
      translated: true,
    },
    {
      labelKey: "library.details.license",
      value: `library.license.${LICENSE_KEY[source.license]}`,
      translated: true,
    },
    ...(source.authors.length === 0
      ? []
      : [{ labelKey: "library.details.authors", value: source.authors.join(", ") }]),
    ...own,
  ];
};
