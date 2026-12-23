/** A row of the properties panel, built by the editor and rendered by layout/properties-form. */
export interface FieldOption {
  readonly value: string;
  /** An i18n key, or the user's own text when `literal`. */
  readonly label: string;
  readonly literal?: boolean;
}

export interface Field {
  readonly key: string;
  readonly labelKey: string;
  /** Values of the label's placeholders ("Módulo {{n}}"). */
  readonly labelValues?: Readonly<Record<string, string>>;
  readonly kind: "number" | "select" | "text";
  readonly value: number | string;
  readonly options?: readonly FieldOption[];
  /** Number fields: where the value lives in props ("params.width" for furniture). */
  readonly path?: readonly string[];
  /** Edits that change more than one prop (a joinery run's width): the new props, if valid. */
  readonly update?: (value: number | string) => Readonly<Record<string, unknown>> | undefined;
}
