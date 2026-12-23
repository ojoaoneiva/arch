/** Renderer composition root: platform, language and the editor shell. */
import { createI18n } from "@grafita/i18n";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/app.tsx";
import { TranslateProvider, type Translate } from "./i18n/i18n-context.tsx";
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
import "./layout/navigator.css";
import "./layout/view-chrome.css";

const platform = electronPlatform() ?? browserPlatform();
const i18n = createI18n({ language: "pt-BR" });
const translate: Translate = (key, values) => i18n.t(key, values ?? {});

const root = document.getElementById("root");
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <TranslateProvider translate={translate}>
        <App platform={platform} />
      </TranslateProvider>
    </StrictMode>,
  );
  document.documentElement.dataset["ready"] = "true";
}
