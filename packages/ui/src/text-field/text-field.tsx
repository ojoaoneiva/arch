import { useId } from "react";
import type { InputHTMLAttributes } from "react";
import type { JSX } from "react";

export type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "className" | "aria-describedby" | "aria-invalid"
> & {
  readonly label: string;
  readonly unit?: string;
  readonly error?: string;
};

export function TextField({ label, unit, error, ...props }: TextFieldProps): JSX.Element {
  const fieldId = useId();
  const unitId = `${fieldId}-unit`;
  const errorId = `${fieldId}-error`;
  const describedBy =
    [unit ? unitId : undefined, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <div className="ui-field">
      <label className="ui-field-label" htmlFor={fieldId}>
        {label}
      </label>
      <span className="ui-field-control" data-error={Boolean(error)}>
        <input
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          className="ui-field-input"
          id={fieldId}
          {...props}
        />
        {unit ? (
          <span className="ui-field-unit" id={unitId}>
            {unit}
          </span>
        ) : null}
      </span>
      {error ? (
        <span className="ui-field-error" id={errorId} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
