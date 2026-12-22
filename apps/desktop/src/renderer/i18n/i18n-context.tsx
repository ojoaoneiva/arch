/** Gives components a translate function; the i18n instance is created at the composition root. */
import { createContext, useContext, type JSX, type ReactNode } from "react";

export type Translate = (key: string, values?: Readonly<Record<string, string>>) => string;

const TranslateContext = createContext<Translate | undefined>(undefined);

export const TranslateProvider = ({
  translate,
  children,
}: {
  readonly translate: Translate;
  readonly children: ReactNode;
}): JSX.Element => (
  <TranslateContext.Provider value={translate}>{children}</TranslateContext.Provider>
);

export const useTranslate = (): Translate => {
  const translate = useContext(TranslateContext);
  if (translate === undefined) throw new Error("useTranslate outside TranslateProvider");
  return translate;
};
