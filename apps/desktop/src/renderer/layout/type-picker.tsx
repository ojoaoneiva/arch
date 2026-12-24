/**
 * The type card on top of Properties (design board "Seletor dentro de Propriedades · estados"):
 * collapsed, one line shows the current type with its sizes; a click opens the list, which a
 * search and a category menu filter. A pick applies and closes it, Esc closes it too, and the
 * footer counts what is shown and makes a new type from the current one. Presentational.
 */
import { useState, type JSX } from "react";
import { LineIcon } from "../icons/line-icon.tsx";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { LayerThumb } from "./layer-strip.tsx";
import { NEW_TYPE, optionLabel, type FormField, type FormOption } from "./form-field.ts";

export interface TypePickerProps {
  readonly field: FormField;
  readonly onPick: (value: string) => void;
}

const matches = (t: Translate, option: FormOption, query: string): boolean => {
  const q = query.trim().toLocaleLowerCase();
  return `${optionLabel(t, option)} ${detailOf(t, option) ?? ""}`.toLocaleLowerCase().includes(q);
};

const detailOf = (t: Translate, option: FormOption): string | undefined => {
  if (option.detailKey !== undefined) return t(option.detailKey, option.detailValues);
  return option.group === undefined ? undefined : t(option.group);
};

const groupsOf = (options: readonly FormOption[]): string[] => [
  ...new Set(options.flatMap((option) => (option.group === undefined ? [] : [option.group]))),
];

interface NameProps {
  readonly option: FormOption | undefined;
  /** i18n key of a line that replaces the option's detail. */
  readonly detailKey?: string | undefined;
}

const Thumb = ({ option }: { readonly option: FormOption | undefined }): JSX.Element | null =>
  option?.layers === undefined ? null : <LayerThumb layers={option.layers} />;

const Name = ({ option, detailKey }: NameProps): JSX.Element => {
  const t = useTranslate();
  const own = option === undefined ? undefined : detailOf(t, option);
  const detail = detailKey === undefined ? own : t(detailKey);
  return (
    <span className="app-type-text" data-thumb={option?.layers !== undefined}>
      <Thumb option={option} />
      <span className="app-type-name">{option === undefined ? "—" : optionLabel(t, option)}</span>
      {detail === undefined ? null : <span className="app-type-detail">{detail}</span>}
    </span>
  );
};

interface CategoryProps {
  readonly options: readonly FormOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
}

/** "Todas 18" and one entry per group, each with how many types it holds. */
const Category = ({ options, value, onChange }: CategoryProps): JSX.Element | null => {
  const t = useTranslate();
  const groups = groupsOf(options);
  if (groups.length < 2) return null;
  const count = (group: string): number => options.filter((o) => o.group === group).length;
  return (
    <select
      aria-label={t("properties.typeCategory")}
      className="app-type-category"
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
      value={value}
    >
      <option value="">{`${t("properties.allTypes")} · ${String(options.length)}`}</option>
      {groups.map((group) => (
        <option key={group} value={group}>{`${t(group)} · ${String(count(group))}`}</option>
      ))}
    </select>
  );
};

interface ListProps {
  readonly field: FormField;
  readonly options: readonly FormOption[];
  readonly onPick: (value: string) => void;
}

const List = ({ field, options, onPick }: ListProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-type-list" role="listbox" aria-label={t(field.labelKey)}>
      {options.map((option) => (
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
          <Name option={option} />
          {option.value === String(field.value) ? (
            <LineIcon name="check" size={14} strokeWidth={1.8} />
          ) : null}
        </button>
      ))}
    </div>
  );
};

interface FooterProps {
  readonly field: FormField;
  readonly shown: number;
  readonly onNew: () => void;
}

const Footer = ({ field, shown, onNew }: FooterProps): JSX.Element => {
  const t = useTranslate();
  const total = String(field.options?.length ?? 0);
  return (
    <div className="app-type-footer">
      <span className="app-type-count">
        {t("properties.typeCount", { shown: String(shown), total })}
      </span>
      {field.creates === true ? (
        <button className="app-type-new" onClick={onNew} type="button">
          {t("properties.newType")}
        </button>
      ) : null}
    </div>
  );
};

/** The open list: the search, the category menu, the options and the footer. */
const Expanded = ({ field, onPick }: TypePickerProps): JSX.Element => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const options = field.options ?? [];
  const shown = options.filter(
    (option) => (group === "" || option.group === group) && matches(t, option, query),
  );
  const current = options.find((option) => option.value === String(field.value));
  const name = current === undefined ? t(field.labelKey) : optionLabel(t, current);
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
      <Category onChange={setGroup} options={options} value={group} />
      <List field={field} onPick={onPick} options={shown} />
      <Footer
        field={field}
        onNew={() => {
          onPick(`${NEW_TYPE}${t("properties.typeCopy", { name })}`);
        }}
        shown={shown.length}
      />
    </>
  );
};

export const TypePicker = ({ field, onPick }: TypePickerProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const current = (field.options ?? []).find((option) => option.value === String(field.value));
  return (
    <section
      aria-label={t(field.labelKey)}
      className="app-type-picker"
      data-open={open}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <div className="app-type-head">
        <h3 className="app-panel-heading">{t(field.labelKey)}</h3>
        <span className="app-type-library">{t("properties.typeLibrary")}</span>
      </div>
      <button
        aria-expanded={open}
        className="app-type-card"
        onClick={() => {
          setOpen(!open);
        }}
        type="button"
      >
        <Name detailKey={field.cardDetailKey} option={current} />
        <LineIcon name={open ? "collapse" : "unfold"} size={14} strokeWidth={1.6} />
      </button>
      {open ? (
        <Expanded
          field={field}
          onPick={(value) => {
            onPick(value);
            setOpen(false);
          }}
        />
      ) : null}
    </section>
  );
};
