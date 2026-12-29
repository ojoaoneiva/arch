/** One field of a properties form and its options (shared by the form and the type card). */
import type { WallLayer } from "@grafita/core";
import type { Translate } from "../i18n/i18n-context.tsx";

export interface FormOption {
  readonly value: string;
  readonly label: string;
  readonly literal?: boolean;
  readonly group?: string;
  readonly detailKey?: string;
  readonly detailValues?: Readonly<Record<string, string>>;
  readonly layers?: readonly WallLayer[];
}

export { NEW_TYPE } from "../editor/bim/element-fields.ts";

export interface FormField {
  readonly key: string;
  readonly labelKey: string;
  readonly labelValues?: Readonly<Record<string, string>>;
  readonly kind: "number" | "select" | "text" | "color";
  readonly value: number | string;
  readonly options?: readonly FormOption[];
  readonly section?: string;
  readonly sectionValues?: Readonly<Record<string, string>>;
  readonly unit?: string;
  readonly picker?: true;
  readonly creates?: true;
  readonly cardDetailKey?: string;
}

/** An option's label: translated, unless it is a literal (a type name the user gave). */
export const optionLabel = (t: Translate, option: FormOption): string =>
  option.literal === true ? option.label : t(option.label);
