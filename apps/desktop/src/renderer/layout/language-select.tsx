/** The interface language picker of the title bar (M5.8); each language named in itself. */
import { isLanguage } from "@grafita/i18n";
import type { JSX } from "react";
import { useLanguage } from "../i18n/language-context.tsx";
import { useTranslate } from "../i18n/i18n-context.tsx";

export const LanguageSelect = (): JSX.Element => {
  const t = useTranslate();
  const { language, languages, change } = useLanguage();
  return (
    <select
      aria-label={t("app.language")}
      onChange={(event) => {
        const value = event.currentTarget.value;
        if (isLanguage(value)) change(value);
      }}
      value={language}
    >
      {languages.map((code) => (
        <option key={code} value={code}>
          {t(`language.${code}`)}
        </option>
      ))}
    </select>
  );
};
