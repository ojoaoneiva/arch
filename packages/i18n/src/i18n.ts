import { createInstance } from "i18next";
import type { i18n } from "i18next";
import ptBR from "./locales/pt-BR/common.json" with { type: "json" };
import en from "./locales/en/common.json" with { type: "json" };
import es from "./locales/es/common.json" with { type: "json" };
// The content library's names (M8): one key per catalog id, written by the content pipeline.
import ptBRContent from "./locales/pt-BR/content.json" with { type: "json" };
import enContent from "./locales/en/content.json" with { type: "json" };
import esContent from "./locales/es/content.json" with { type: "json" };

/** The interface languages with a full catalog (M5.8). */
export const LANGUAGES = ["pt-BR", "en", "es"] as const;
export type Language = (typeof LANGUAGES)[number];

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);

/** Creates an independent, synchronously initialized instance with bundled catalogs. */
export function createI18n({ language = "pt-BR" }: { language?: string } = {}): i18n {
  const instance = createInstance();
  void instance.init({
    lng: language,
    fallbackLng: "pt-BR",
    initAsync: false,
    defaultNS: "common",
    resources: {
      "pt-BR": { common: structuredClone(ptBR), content: ptBRContent },
      en: { common: structuredClone(en), content: enContent },
      es: { common: structuredClone(es), content: esContent },
    },
  });
  return instance;
}
