/** A row of the properties panel, built by the editor and rendered by layout/properties-form. */
import type { Command, WallLayer } from "@grafita/core";

export interface FieldOption {
  readonly value: string;
  /** An i18n key, or the user's own text when `literal`. */
  readonly label: string;
  readonly literal?: boolean;
  /** i18n key of the group it is listed under in a type picker (furniture: "Estar"). */
  readonly group?: string;
  /** i18n key of the line under its name in a type picker ("15 cm · 3 camadas"). */
  readonly detailKey?: string;
  readonly detailValues?: Readonly<Record<string, string>>;
  /** A wall type's layers, drawn as its thumbnail. */
  readonly layers?: readonly WallLayer[];
}

export interface Field {
  readonly key: string;
  readonly labelKey: string;
  /** Values of the label's placeholders ("Módulo {{n}}"). */
  readonly labelValues?: Readonly<Record<string, string>>;
  readonly kind: "number" | "select" | "text" | "color";
  readonly value: number | string;
  readonly options?: readonly FieldOption[];
  /** Number fields: where the value lives in props ("params.width" for furniture). */
  readonly path?: readonly string[];
  /** Edits that change more than one prop (a joinery run's width): the new props, if valid. */
  readonly update?: (value: number | string) => Readonly<Record<string, unknown>> | undefined;
  /** i18n key of the panel section it goes in (Geometria, Abertura...); see field-layout. */
  readonly section?: string;
  readonly sectionValues?: Readonly<Record<string, string>>;
  /** Unit shown inside the input ("mm", "°"). */
  readonly unit?: string;
  /** The element's type or family: a card on top that opens a searchable list (M5B). */
  readonly picker?: true;
  /** The card's line under the current type, over the type's own ("Personalizada"). */
  readonly cardDetailKey?: string;
  /** A picker that can make a new type from the current one ("+ Novo tipo"). */
  readonly creates?: true;
  /** The command that copies the current type under `name` and gives it to the element. */
  readonly create?: (name: string) => Command | undefined;
}
