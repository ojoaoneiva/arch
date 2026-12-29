/**
 * Figuras (M9, M10.27): the vegetation the author made and the people, in groups, one tile per
 * figure with its picture or its silhouette; the chosen tile is what each click of the tool sets
 * down. Presentation only: the container (app/figures-container.tsx) lists the options and
 * keeps the choice.
 */
import type { JSX } from "react";

export interface FigureOption {
  readonly id: string;
  readonly label: string;
  readonly image?: string | undefined;
  /** A silhouette instead of a picture: the outline of an SVG path and its box. */
  readonly outline?: { readonly path: string; readonly box: string } | undefined;
}

export interface FigureGroup {
  readonly title: string;
  readonly options: readonly FigureOption[];
  /** Shown when the group has nothing yet. */
  readonly empty: string;
}

export interface FigurePickerProps {
  readonly groups: readonly FigureGroup[];
  readonly chosen: string | undefined;
  readonly onChoose: (id: string) => void;
}

const Thumb = ({ image, outline }: FigureOption): JSX.Element | null => {
  if (outline !== undefined)
    return (
      <svg aria-hidden="true" className="app-figure-outline" viewBox={outline.box}>
        <path d={outline.path} fillRule="evenodd" />
      </svg>
    );
  return image === undefined ? null : <img alt="" src={image} />;
};

const Tile = (p: {
  readonly option: FigureOption;
  readonly chosen: boolean;
  readonly onChoose: (id: string) => void;
}): JSX.Element => (
  <li className="app-library-tile" data-chosen={p.chosen}>
    <button
      aria-pressed={p.chosen}
      className="app-library-pick"
      onClick={() => {
        p.onChoose(p.option.id);
      }}
      title={p.option.label}
      type="button"
    >
      <span className="app-library-thumb app-figure-thumb">
        <Thumb {...p.option} />
      </span>
      <span className="app-library-name">{p.option.label}</span>
    </button>
  </li>
);

export const FigurePicker = ({ groups, chosen, onChoose }: FigurePickerProps): JSX.Element => (
  <>
    {groups.map(({ title, options, empty }) => (
      <section aria-label={title} key={title}>
        <h3 className="app-figure-title">{title}</h3>
        {options.length === 0 ? (
          <p className="app-empty">{empty}</p>
        ) : (
          <ul className="app-library-grid app-figure-grid">
            {options.map((option) => (
              <Tile
                chosen={option.id === chosen}
                key={option.id}
                onChoose={onChoose}
                option={option}
              />
            ))}
          </ul>
        )}
      </section>
    ))}
  </>
);
