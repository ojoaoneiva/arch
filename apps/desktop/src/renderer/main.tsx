/** Renderer composition root: platform, language and the editor shell. */
import { createI18n, LANGUAGES, type Language } from "@grafita/i18n";
import { StrictMode, useMemo, useState, type JSX } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/app.tsx";
import { TranslateProvider, type Translate } from "./i18n/i18n-context.tsx";
import { LanguageProvider, storedLanguage, storeLanguage } from "./i18n/language-context.tsx";
import { browserPlatform } from "./platform/browser-platform.ts";
import { electronPlatform } from "./platform/electron-platform.ts";
// Inter (OFL-1.1) is bundled: the interface looks the same on every machine, with no network.
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@grafita/ui/styles.css";
import "./app/shell.css";
import "./layout/bars.css";
import "./layout/panels.css";
import "./layout/type-picker.css";
import "./layout/composition.css";
import "./layout/navigator.css";
import "./layout/view-chrome.css";
import "./layout/photoreal.css";
import "./layout/conceal.css";
import "./layout/view3d-panels.css";
import "./layout/library.css";

const platform = electronPlatform() ?? browserPlatform();
const storage = typeof window === "undefined" ? undefined : window.localStorage;
const i18n = createI18n({ language: storedLanguage(storage) });

/** Holds the language: a change makes a new translate function, so every text renders again. */
const Root = (): JSX.Element => {
  const [language, setLanguage] = useState<Language>(storedLanguage(storage));
  const translate = useMemo<Translate>(
    () => (key, values) => i18n.t(key, { ...values, lng: language }),
    [language],
  );
  const choice = useMemo(
    () => ({
      language,
      languages: LANGUAGES,
      change: (next: Language) => {
        storeLanguage(storage, next);
        setLanguage(next);
      },
    }),
    [language],
  );
  return (
    <LanguageProvider choice={choice}>
      <TranslateProvider translate={translate}>
        <App platform={platform} />
      </TranslateProvider>
    </LanguageProvider>
  );
};

const root = document.getElementById("root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
  document.documentElement.dataset["ready"] = "true";
}
