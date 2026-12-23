/**
 * A titled group of properties (a view, a sheet, the title-block data) with an optional delete
 * action. Presentational: the container builds the fields and turns edits into commands.
 */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { PropertiesForm, type FormField } from "./properties-form.tsx";

export interface FormSectionProps {
  readonly titleKey: string;
  readonly fields: readonly FormField[];
  readonly onChange: (key: string, value: string) => void;
  /** The delete button's label key; no button without it. */
  readonly deleteKey?: string;
  readonly onDelete?: () => void;
}

export const FormSection = ({
  titleKey,
  fields,
  onChange,
  deleteKey,
  onDelete,
}: FormSectionProps): JSX.Element => {
  const t = useTranslate();
  return (
    <section aria-label={t(titleKey)} className="app-form-section">
      <h3 className="app-panel-heading">{t(titleKey)}</h3>
      <PropertiesForm fields={fields} onChange={onChange} />
      {deleteKey === undefined || onDelete === undefined ? null : (
        <button className="app-link-button" onClick={onDelete} type="button">
          {t(deleteKey)}
        </button>
      )}
    </section>
  );
};
