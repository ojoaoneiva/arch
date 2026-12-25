/**
 * Finding things in the library (M8): by tab, by category, by favourites and by text. The text
 * matches the start of the words of the entry's name in the interface language, its id, its
 * category and its tags, ignoring case and accents ("ipe" finds "Ipê-amarelo" but not "pipe");
 * every word typed must match.
 */
import {
  SECTION_OF,
  type CatalogEntry,
  type LibrarySection,
  type MaterialCategory,
  type ModelCategory,
} from "./catalog-schema.ts";

export type LibraryCategory = MaterialCategory | ModelCategory;

export interface LibraryQuery {
  readonly section?: LibrarySection | undefined;
  readonly category?: LibraryCategory | undefined;
  readonly text?: string | undefined;
  /** Only these ids (the favourites), when given. */
  readonly only?: ReadonlySet<string> | undefined;
}

/** Lower case, no accents, no spaces at the ends. */
export const folded = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export const sectionOf = (entry: CatalogEntry): LibrarySection =>
  entry.kind === "material" ? "materials" : SECTION_OF[entry.category];

const words = (text: string | undefined): readonly string[] =>
  folded(text ?? "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);

const haystack = (entry: CatalogEntry, nameOf: (id: string) => string): readonly string[] =>
  words([nameOf(entry.id), entry.id, entry.category, ...entry.tags].join(" "));

const inScope = (entry: CatalogEntry, query: LibraryQuery): boolean =>
  (query.section === undefined || sectionOf(entry) === query.section) &&
  (query.category === undefined || entry.category === query.category) &&
  (query.only === undefined || query.only.has(entry.id));

export const searchLibrary = (
  entries: readonly CatalogEntry[],
  query: LibraryQuery,
  nameOf: (id: string) => string,
): CatalogEntry[] => {
  const wanted = words(query.text);
  const matches = (entry: CatalogEntry): boolean => {
    const own = haystack(entry, nameOf);
    return wanted.every((w) => own.some((word) => word.startsWith(w)));
  };
  return entries.filter((entry) => inScope(entry, query) && matches(entry));
};

/** The categories a tab holds, in the order they first appear. */
export const categoriesIn = (
  entries: readonly CatalogEntry[],
  section: LibrarySection,
): LibraryCategory[] => [
  ...new Set(entries.filter((e) => sectionOf(e) === section).map((e) => e.category)),
];
