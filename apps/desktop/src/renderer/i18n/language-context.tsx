/**
 * The interface language and how to change it (M5.8). The choice is kept on this machine only
 * (localStorage of the window), like any other interface preference; it never leaves it.
 */
import { isLanguage, LANGUAGES, type Language } from "@grafita/i18n";
import { createContext, useContext, type JSX, type ReactNode } from "react";

export interface LanguageChoice {
  readonly language: Language;
  readonly languages: readonly Language[];
  readonly change: (language: Language) => void;
}

const KEY = "grafita.language";

/** The stored language, or pt-BR when none is stored or storage is unavailable. */
export const storedLanguage = (storage: Pick<Storage, "getItem"> | undefined): Language => {
  try {
    const value = storage?.getItem(KEY);
    return isLanguage(value) ? value : "pt-BR";
  } catch {
    return "pt-BR";
  }
};

export const storeLanguage = (
  storage: Pick<Storage, "setItem"> | undefined,
  language: Language,
): void => {
  try {
    storage?.setItem(KEY, language);
  } catch {
    // A preference that cannot be kept is only lost for the next start.
  }
};

const LanguageContext = createContext<LanguageChoice>({
  language: "pt-BR",
  languages: LANGUAGES,
  change: () => undefined,
});

export const LanguageProvider = ({
  choice,
  children,
}: {
  readonly choice: LanguageChoice;
  readonly children: ReactNode;
}): JSX.Element => <LanguageContext.Provider value={choice}>{children}</LanguageContext.Provider>;

export const useLanguage = (): LanguageChoice => useContext(LanguageContext);
