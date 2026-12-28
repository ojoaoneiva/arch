/**
 * Figuras (M9): the vegetation the author made, one tile per variant with its picture; the
 * chosen tile is what each click of the tool sets down. Presentation only: the container
 * (app/figures-container.tsx) lists the options and keeps the choice.
 */
import type { JSX } from "react";

export interface FigureOption {
  readonly id: string;
  readonly label: string;
  readonly image: string | undefined;
}

export interface FigurePickerProps {
  readonly options: readonly FigureOption[];
  readonly chosen: string | undefined;
  readonly onChoose: (id: string) => void;
  /** Shown when the library has no vegetation yet. */
  readonly empty: string;
}

export const FigurePicker = (p: FigurePickerProps): JSX.Element =>
  p.options.length === 0 ? (
    <p className="app-empty">{p.empty}</p>
  ) : (
    <ul className="app-library-grid app-figure-grid">
      {p.options.map((option) => (
        <li className="app-library-tile" data-chosen={option.id === p.chosen} key={option.id}>
          <button
            aria-pressed={option.id === p.chosen}
            className="app-library-pick"
            onClick={() => {
              p.onChoose(option.id);
            }}
            title={option.label}
            type="button"
          >
            <span className="app-library-thumb app-figure-thumb">
              {option.image === undefined ? null : <img alt="" src={option.image} />}
            </span>
            <span className="app-library-name">{option.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
