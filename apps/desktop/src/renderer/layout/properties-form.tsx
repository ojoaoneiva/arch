/**
 * The properties of one element, a view or a sheet (doc 08 §3, design board "Propriedades dos
 * principais elementos"): the type card on top, then titled sections laid out in two columns,
 * units inside the inputs and a segmented control for short choices. Numbers and texts apply on
 * Enter or when the field loses focus; choices apply at once. Presentational: the editor builds
 * the fields (editor/bim/element-fields.ts, field-layout.ts).
 */
import { SegmentedControl } from "@grafita/ui";
import type { JSX } from "react";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { TypePicker } from "./type-picker.tsx";

export interface FormOption {
  readonly value: string;
  readonly label: string;
  readonly literal?: boolean;
  readonly group?: string;
}

export interface FormField {
  readonly key: string;
  readonly labelKey: string;
  readonly labelValues?: Readonly<Record<string, string>>;
  readonly kind: "number" | "select" | "text";
  readonly value: number | string;
  readonly options?: readonly FormOption[];
  readonly section?: string;
  readonly sectionValues?: Readonly<Record<string, string>>;
  readonly unit?: string;
  readonly picker?: true;
}

export interface PropertiesFormProps {
  readonly fields: readonly FormField[];
  readonly onChange: (key: string, value: string) => void;
}

type ChangeProps = {
  readonly field: FormField;
  readonly onChange: PropertiesFormProps["onChange"];
};

/** Up to three choices fit a segmented control; more go in a list. */
const SEGMENTED_MAX = 3;

export const optionLabel = (t: Translate, option: FormOption): string =>
  option.literal === true ? option.label : t(option.label);

const Choice = ({ field, onChange }: ChangeProps): JSX.Element => {
  const t = useTranslate();
  const options = field.options ?? [];
  if (options.length <= SEGMENTED_MAX)
    return (
      <SegmentedControl
        label={t(field.labelKey, field.labelValues)}
        onValueChange={(value) => {
          if (value !== "") onChange(field.key, value);
        }}
        options={options.map((option) => ({ value: option.value, label: optionLabel(t, option) }))}
        value={String(field.value)}
      />
    );
  return (
    <select
      onChange={(event) => {
        onChange(field.key, event.currentTarget.value);
      }}
      value={String(field.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {optionLabel(t, option)}
        </option>
      ))}
    </select>
  );
};

const Entry = ({ field, onChange }: ChangeProps): JSX.Element => {
  const commit = (input: HTMLInputElement): void => {
    if (input.value !== String(field.value)) onChange(field.key, input.value);
  };
  return (
    <span className="app-input">
      <input
        defaultValue={field.value}
        inputMode={field.kind === "number" ? "decimal" : "text"}
        key={`${field.key}:${String(field.value)}`}
        onBlur={(event) => {
          commit(event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit(event.currentTarget);
        }}
      />
      {field.unit === undefined ? null : (
        <span aria-hidden="true" className="app-input-unit">
          {field.unit}
        </span>
      )}
    </span>
  );
};

/** Numbers sit two to a row; texts, lists and segmented choices take the whole row. */
const wide = (field: FormField): boolean => field.kind !== "number";

const Row = ({ field, onChange }: ChangeProps): JSX.Element => {
  const t = useTranslate();
  const label = t(field.labelKey, field.labelValues);
  if (field.kind === "select" && (field.options ?? []).length <= SEGMENTED_MAX)
    return (
      <div className="app-field" data-wide="true">
        <span>{label}</span>
        <Choice field={field} onChange={onChange} />
      </div>
    );
  return (
    <label className="app-field" data-wide={wide(field)}>
      <span>{label}</span>
      {field.kind === "select" ? (
        <Choice field={field} onChange={onChange} />
      ) : (
        <Entry field={field} onChange={onChange} />
      )}
    </label>
  );
};

interface Section {
  readonly id: string;
  readonly values: Readonly<Record<string, string>> | undefined;
  readonly fields: FormField[];
}

/** Sections in the order their first field comes; a module number makes its own section. */
const sectionsOf = (fields: readonly FormField[]): Section[] => {
  const sections = new Map<string, Section>();
  for (const field of fields) {
    const id = field.section ?? "general";
    const key = `${id}:${JSON.stringify(field.sectionValues ?? {})}`;
    const section = sections.get(key) ?? { id, values: field.sectionValues, fields: [] };
    section.fields.push(field);
    sections.set(key, section);
  }
  return [...sections.values()];
};

export const PropertiesForm = ({ fields, onChange }: PropertiesFormProps): JSX.Element => {
  const t = useTranslate();
  const pickers = fields.filter((field) => field.picker === true);
  const rest = fields.filter((field) => field.picker !== true);
  const titled = rest.some((field) => field.section !== undefined);
  return (
    <div className="app-properties-form">
      {pickers.map((field) => (
        <TypePicker
          field={field}
          key={field.key}
          onPick={(value) => {
            onChange(field.key, value);
          }}
        />
      ))}
      {sectionsOf(rest).map((section) => (
        <section
          aria-label={titled ? t(`properties.section.${section.id}`, section.values) : undefined}
          className="app-properties-section"
          key={`${section.id}:${JSON.stringify(section.values ?? {})}`}
        >
          {titled ? (
            <h3 className="app-panel-heading">
              {t(`properties.section.${section.id}`, section.values)}
            </h3>
          ) : null}
          <div className="app-properties-grid">
            {section.fields.map((field) => (
              <Row field={field} key={field.key} onChange={onChange} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
