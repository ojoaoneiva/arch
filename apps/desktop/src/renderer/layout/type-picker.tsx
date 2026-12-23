/**
 * The type card on top of Properties (design board "Seletor dentro de Propriedades"): one line
 * shows the current type, family or preset; a click opens the list, grouped and searchable, and
 * a pick applies and closes it. Esc closes it too. Presentational.
 */
import { useState, type JSX } from "react";
import { LineIcon } from "../icons/line-icon.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { optionLabel, type FormField, type FormOption } from "./properties-form.tsx";

export interface TypePickerProps {
  readonly field: FormField;
  readonly onPick: (value: string) => void;
}

const matches = (label: string, query: string): boolean =>
  label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

const groupsOf = (options: readonly FormOption[]): (string | undefined)[] => [
  ...new Set(options.map((option) => option.group)),
];

interface ListProps {
  readonly field: FormField;
  readonly options: readonly FormOption[];
  readonly onPick: (value: string) => void;
}

const List = ({ field, options, onPick }: ListProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-type-list" role="listbox" aria-label={t(field.labelKey)}>
      {groupsOf(options).map((group) => (
        <div
          className="app-type-group"
          key={group ?? ""}
          role="group"
          aria-label={group === undefined ? undefined : t(group)}
        >
          {group === undefined ? null : <p className="app-type-group-title">{t(group)}</p>}
          {options
            .filter((option) => option.group === group)
            .map((option) => (
              <button
                aria-selected={option.value === String(field.value)}
                className="app-type-option"
                key={option.value}
                onClick={() => {
                  onPick(option.value);
                }}
                role="option"
                type="button"
              >
                {optionLabel(t, option)}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
};

/** The open list: a search field, the options and how many the search leaves. */
const Expanded = ({ field, onPick }: TypePickerProps): JSX.Element => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const options = field.options ?? [];
  const shown = options.filter((option) => matches(optionLabel(t, option), query));
  return (
    <>
      <input
        aria-label={t("panel.search")}
        autoFocus
        className="app-type-search"
        onChange={(event) => {
          setQuery(event.currentTarget.value);
        }}
        placeholder={t("panel.search")}
        type="search"
        value={query}
      />
      <List field={field} onPick={onPick} options={shown} />
      <p className="app-type-count">
        {t("properties.typeCount", { shown: String(shown.length), total: String(options.length) })}
      </p>
    </>
  );
};

export const TypePicker = ({ field, onPick }: TypePickerProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const current = (field.options ?? []).find((option) => option.value === String(field.value));
  const close = (): void => {
    setOpen(false);
  };
  return (
    <section
      aria-label={t(field.labelKey)}
      className="app-type-picker"
      data-open={open}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <h3 className="app-panel-heading">{t(field.labelKey)}</h3>
      <button
        aria-expanded={open}
        className="app-type-card"
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
        type="button"
      >
        <span className="app-type-name">
          {current === undefined ? "—" : optionLabel(t, current)}
        </span>
        {current?.group === undefined ? null : (
          <span className="app-type-detail">{t(current.group)}</span>
        )}
        <LineIcon name={open ? "collapse" : "chevron"} size={14} strokeWidth={1.6} />
      </button>
      {open ? (
        <Expanded
          field={field}
          onPick={(value) => {
            onPick(value);
            close();
          }}
        />
      ) : null}
    </section>
  );
};
