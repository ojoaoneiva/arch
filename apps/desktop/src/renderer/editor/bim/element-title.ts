/**
 * The name on top of Properties (design board "Propriedades dos principais elementos"): what the
 * element is ("Parede", "Porta"), or its own name when it has one (a cabinet, a room, an
 * imported object), or its family ("Sofá"). Registered by kind (rule 4).
 */
import { importedAsset, type Element } from "@grafita/core";
import type { Translate } from "../../i18n/i18n-context.tsx";

const named = (fallbackKey: string) => (e: Element, t: Translate) => {
  const name = e.props["name"];
  return typeof name === "string" && name.trim() !== "" ? name : t(fallbackKey);
};

const TITLES: Readonly<Record<string, (e: Element, t: Translate) => string>> = {
  furniture: (e, t) => t(`furniture.${String(e.props["family"])}`),
  device: (e, t) => t(`symbol.${String(e.props["symbol"])}`),
  joinery: named("toolbar.cabinet"),
  room: named("toolbar.room"),
  entourage: (e, t) => t(`figures.person.${String(e.props["figure"])}`),
  "room-separator": (_e, t) => t("toolbar.roomSeparator"),
  object3d: named("toolbar.import"),
  dimension: (_e, t) => t("toolbar.menu.dimensions"),
  "block-insert": (_e, t) => t("panel.blocks"),
  "library-object": (e, t) => {
    const model = String(e.props["model"]);
    return importedAsset(model) === undefined
      ? t(`content:${model}`)
      : named("toolbar.import")(e, t);
  },
};

/** The title of one element; a kind without a name of its own reads "Elemento". */
export const elementTitle = (element: Element, t: Translate): string => {
  const own = TITLES[element.kind];
  if (own !== undefined) return own(element, t);
  const key = `toolbar.${element.kind}`;
  const label = t(key);
  return label === key ? t("properties.element") : label;
};
