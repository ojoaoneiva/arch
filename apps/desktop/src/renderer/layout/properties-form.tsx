/**
 * The properties of one building element (doc 08 §3): one row per field, built by the editor
 * (editor/bim/element-fields.ts). Numbers and texts apply on Enter or when the field loses
 * focus; selects apply at once. Presentational: no model logic here.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface FormOption {
  readonly value: string;
  readonly label: string;
  readonly literal?: boolean;
}

export interface FormField {
  readonly key: string;
  readonly labelKey: string;
  readonly labelValues?: Readonly<Record<string, string>>;
  readonly kind: "number" | "select" | "text";
  readonly value: number | string;
  readonly options?: readonly FormOption[];
}

export interface PropertiesFormProps {
  readonly fields: readonly FormField[];
  readonly onChange: (key: string, value: string) => void;
}

const Input = ({
  field,
  onChange,
}: {
  readonly field: FormField;
  readonly onChange: PropertiesFormProps["onChange"];
}): JSX.Element => {
  const t = useTranslate();
  if (field.kind === "select") {
    return (
      <select
        onChange={(event) => {
          onChange(field.key, event.currentTarget.value);
        }}
        value={String(field.value)}
      >
        {(field.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.literal === true ? option.label : t(option.label)}
          </option>
        ))}
      </select>
    );
  }
  const commit = (input: HTMLInputElement): void => {
    if (input.value !== String(field.value)) onChange(field.key, input.value);
  };
  return (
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
  );
};

export const PropertiesForm = ({ fields, onChange }: PropertiesFormProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-properties-form">
      {fields.map((field) => (
        <label className="app-field" key={field.key}>
          <span>{t(field.labelKey, field.labelValues)}</span>
          <Input field={field} onChange={onChange} />
        </label>
      ))}
    </div>
  );
};
