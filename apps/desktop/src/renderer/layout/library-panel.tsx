/**
 * The library panel (M8, ADR-062): the content library like a catalogue. On top, the tab
 * (materials, vegetation, furniture, lighting, decoration, landscaping, urban), the category,
 * a search field and the favourites filter; then a grid of thumbnails, each with its name and
 * a star; under it the chosen entry: its 3D preview, its facts and what to do with it.
 * Presentation only: the container gives the texts already translated.
 */
import type { JSX, ReactNode } from "react";

export interface LibraryOption {
  readonly value: string;
  readonly label: string;
}

export interface LibraryItem {
  readonly id: string;
  readonly name: string;
  /** The picture's URL; a colour swatch (CSS) shows when there is none. */
  readonly thumb?: string | undefined;
  readonly swatch: string;
  readonly favourite: boolean;
}

export interface LibraryTexts {
  readonly section: string;
  readonly category: string;
  readonly allCategories: string;
  readonly search: string;
  readonly favouritesOnly: string;
  readonly favourite: string;
  readonly empty: string;
  readonly count: string;
}

export interface LibraryPanelProps {
  readonly texts: LibraryTexts;
  readonly sections: readonly LibraryOption[];
  readonly section: string;
  readonly onSection: (value: string) => void;
  readonly categories: readonly LibraryOption[];
  readonly category: string;
  readonly onCategory: (value: string) => void;
  readonly text: string;
  readonly onText: (value: string) => void;
  readonly favouritesOnly: boolean;
  readonly onFavouritesOnly: (on: boolean) => void;
  readonly items: readonly LibraryItem[];
  readonly selected: string | undefined;
  readonly onSelect: (id: string) => void;
  readonly onFavourite: (id: string) => void;
  /** The chosen entry's preview, facts and actions. */
  readonly details?: ReactNode;
}

export const LibrarySelect = (props: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly LibraryOption[];
  readonly onChange: (value: string) => void;
}): JSX.Element => (
  <label className="app-library-field">
    <span>{props.label}</span>
    <select
      onChange={(event) => {
        props.onChange(event.target.value);
      }}
      value={props.value}
    >
      {props.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

const Filters = (p: LibraryPanelProps): JSX.Element => (
  <div className="app-library-filters">
    <LibrarySelect
      label={p.texts.section}
      onChange={p.onSection}
      options={p.sections}
      value={p.section}
    />
    <LibrarySelect
      label={p.texts.category}
      onChange={p.onCategory}
      options={[{ value: "", label: p.texts.allCategories }, ...p.categories]}
      value={p.category}
    />
    <input
      aria-label={p.texts.search}
      className="app-library-search"
      onChange={(event) => {
        p.onText(event.target.value);
      }}
      placeholder={p.texts.search}
      type="search"
      value={p.text}
    />
    <label className="app-library-toggle">
      <input
        checked={p.favouritesOnly}
        onChange={(event) => {
          p.onFavouritesOnly(event.target.checked);
        }}
        type="checkbox"
      />
      {p.texts.favouritesOnly}
    </label>
  </div>
);

/** A five-pointed star, filled for a favourite. */
const Star = ({ on }: { readonly on: boolean }): JSX.Element => (
  <svg aria-hidden="true" height="12" viewBox="0 0 24 24" width="12">
    <path
      d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
      fill={on ? "currentColor" : "none"}
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);

const Tile = ({
  item,
  chosen,
  onSelect,
  onFavourite,
  favourite,
}: {
  readonly item: LibraryItem;
  readonly chosen: boolean;
  readonly onSelect: (id: string) => void;
  readonly onFavourite: (id: string) => void;
  readonly favourite: string;
}): JSX.Element => (
  <li className="app-library-tile" data-chosen={chosen}>
    <button
      aria-pressed={chosen}
      className="app-library-pick"
      onClick={() => {
        onSelect(item.id);
      }}
      title={item.name}
      type="button"
    >
      <span className="app-library-thumb" style={{ background: item.swatch }}>
        {item.thumb === undefined ? null : <img alt="" loading="lazy" src={item.thumb} />}
      </span>
      <span className="app-library-name">{item.name}</span>
    </button>
    <button
      aria-label={favourite}
      aria-pressed={item.favourite}
      className="app-library-star"
      onClick={() => {
        onFavourite(item.id);
      }}
      type="button"
    >
      <Star on={item.favourite} />
    </button>
  </li>
);

export const LibraryPanel = (p: LibraryPanelProps): JSX.Element => (
  <div className="app-library">
    <Filters {...p} />
    <p className="app-library-count">{p.texts.count}</p>
    {p.items.length === 0 ? (
      <p className="app-empty">{p.texts.empty}</p>
    ) : (
      <ul className="app-library-grid">
        {p.items.map((item) => (
          <Tile
            chosen={item.id === p.selected}
            favourite={p.texts.favourite}
            item={item}
            key={item.id}
            onFavourite={p.onFavourite}
            onSelect={p.onSelect}
          />
        ))}
      </ul>
    )}
    {p.details === undefined ? null : <div className="app-library-details">{p.details}</div>}
  </div>
);

export interface LibraryDetailsProps {
  readonly name: string;
  readonly preview: ReactNode;
  readonly lines: readonly { readonly label: string; readonly value: string }[];
  /** Variant and scale of a model, or the surface of a material. */
  readonly controls?: ReactNode;
  readonly action: string;
  readonly onAction: () => void;
}

export const LibraryDetails = (p: LibraryDetailsProps): JSX.Element => (
  <section aria-label={p.name} className="app-library-detail">
    <div className="app-library-preview">{p.preview}</div>
    <h3 className="app-panel-heading">{p.name}</h3>
    <dl className="app-library-facts">
      {p.lines.map((line) => (
        <div key={line.label}>
          <dt>{line.label}</dt>
          <dd>{line.value}</dd>
        </div>
      ))}
    </dl>
    {p.controls}
    <button
      className="ui-button ui-button--primary app-library-action"
      onClick={p.onAction}
      type="button"
    >
      {p.action}
    </button>
  </section>
);
