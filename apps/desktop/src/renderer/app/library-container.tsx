/**
 * The library tab of the side panel (M8, ADR-062): reads the bundled catalog and the session,
 * keeps the filter, the favourites and the chosen entry, and turns "Inserir" and "Aplicar" into
 * the session's defaults and tools (rule 2: the tools change the model, by commands). The
 * pictures the catalog lacks are snapshots of the preview, kept for the session.
 */
import {
  libraryEntry,
  LIBRARY_SECTIONS,
  type CatalogEntry,
  type LibraryCategory,
  type LibrarySection,
} from "@grafita/content";
import { useState, type JSX } from "react";
import {
  browse,
  INITIAL_FILTER,
  sectionCategories,
  storedFavourites,
  storeFavourites,
  toggled,
  type LibraryFilter,
} from "../editor/library/library-browser.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { LibraryPanel, type LibraryItem, type LibraryTexts } from "../layout/library-panel.tsx";
import { LibraryEntryDetails } from "./library-details.tsx";

const storage = (): Storage | undefined =>
  typeof window === "undefined" ? undefined : window.localStorage;

/** Pictures drawn by the preview this session, by entry id. */
const SNAPSHOTS = new Map<string, string>();

const css = ([r, g, b]: readonly [number, number, number]): string =>
  `rgb(${String(Math.round(r * 255))} ${String(Math.round(g * 255))} ${String(Math.round(b * 255))})`;

const swatchOf = (entry: CatalogEntry): string =>
  entry.kind === "material" ? css(entry.tint ?? entry.physical?.tint ?? entry.color) : "#eef1f0";

export const thumbOf = (entry: CatalogEntry): string | undefined =>
  (entry.kind === "species" ? undefined : entry.thumb) ?? SNAPSHOTS.get(entry.id);

const itemOf = (
  entry: CatalogEntry,
  t: Translate,
  favourites: ReadonlySet<string>,
): LibraryItem => ({
  id: entry.id,
  name: t(`content:${entry.id}`),
  thumb: thumbOf(entry),
  swatch: swatchOf(entry),
  favourite: favourites.has(entry.id),
});

const useFavourites = (): readonly [ReadonlySet<string>, (id: string) => void] => {
  const [favourites, setFavourites] = useState(() => storedFavourites(storage()));
  const flip = (id: string): void => {
    setFavourites((current) => {
      const next = toggled(current, id);
      storeFavourites(storage(), next);
      return next;
    });
  };
  return [favourites, flip];
};

const isSection = (value: string): value is LibrarySection =>
  (LIBRARY_SECTIONS as readonly string[]).includes(value);

export interface LibraryContainerProps {
  readonly session: EditorSession;
  readonly activate: (toolId: string) => void;
}

const textsOf = (t: Translate, count: number): LibraryTexts => ({
  section: t("library.section"),
  category: t("library.category"),
  allCategories: t("library.allCategories"),
  search: t("library.search"),
  favouritesOnly: t("library.favouritesOnly"),
  favourite: t("library.favourite"),
  empty: t("library.empty"),
  count: t("library.count", { count: String(count) }),
});

/** The filter's controls: tab, category, text and the favourites switch. */
const filterProps = (
  filter: LibraryFilter,
  change: (patch: Partial<LibraryFilter>) => void,
  t: Translate,
) => ({
  section: filter.section,
  sections: LIBRARY_SECTIONS.map((s) => ({ value: s, label: t(`library.sections.${s}`) })),
  onSection: (value: string) => {
    if (isSection(value)) change({ section: value, category: undefined });
  },
  categories: sectionCategories(filter.section).map((c) => ({
    value: c,
    label: t(`library.categories.${c}`),
  })),
  category: filter.category ?? "",
  onCategory: (value: string) => {
    change({ category: value === "" ? undefined : (value as LibraryCategory) });
  },
  text: filter.text,
  onText: (text: string) => {
    change({ text });
  },
  favouritesOnly: filter.favouritesOnly,
  onFavouritesOnly: (on: boolean) => {
    change({ favouritesOnly: on });
  },
});

export const LibraryContainer = ({ session, activate }: LibraryContainerProps): JSX.Element => {
  const t = useTranslate();
  const [filter, setFilter] = useState<LibraryFilter>(INITIAL_FILTER);
  const [favourites, flipFavourite] = useFavourites();
  const [selected, setSelected] = useState<string | undefined>();
  const [, setDrawn] = useState(0);
  const entries = browse(filter, favourites, (id) => t(`content:${id}`));
  const change = (patch: Partial<LibraryFilter>): void => {
    setFilter((current) => ({ ...current, ...patch }));
  };
  const chosen = libraryEntry(selected);
  const remember = (url: string): void => {
    if (chosen === undefined || thumbOf(chosen) !== undefined) return;
    SNAPSHOTS.set(chosen.id, url);
    setDrawn((n) => n + 1);
  };
  return (
    <LibraryPanel
      {...filterProps(filter, change, t)}
      details={
        chosen === undefined ? undefined : (
          <LibraryEntryDetails
            activate={activate}
            entry={chosen}
            fallback={thumbOf(chosen)}
            onSnapshot={remember}
            session={session}
          />
        )
      }
      items={entries.map((e) => itemOf(e, t, favourites))}
      onFavourite={flipFavourite}
      onSelect={setSelected}
      selected={selected}
      texts={textsOf(t, entries.length)}
    />
  );
};
