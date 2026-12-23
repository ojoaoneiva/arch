// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { LanguageProvider, storedLanguage, storeLanguage } from "../i18n/language-context.tsx";
import { LanguageSelect } from "./language-select.tsx";

describe("language picker", () => {
  it("lists the languages by their own names and changes the language", () => {
    const change = vi.fn();
    render(
      <LanguageProvider choice={{ language: "pt-BR", languages: ["pt-BR", "en"], change }}>
        <TranslateProvider translate={(key) => key}>
          <LanguageSelect />
        </TranslateProvider>
      </LanguageProvider>,
    );
    const select = screen.getByLabelText("app.language");
    expect(screen.getByText("language.en")).toBeTruthy();
    fireEvent.change(select, { target: { value: "en" } });
    expect(change).toHaveBeenCalledWith("en");
  });

  it("keeps the choice in local storage and falls back to pt-BR", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    expect(storedLanguage(storage)).toBe("pt-BR");
    storeLanguage(storage, "en");
    expect(storedLanguage(storage)).toBe("en");
    store.set("grafita.language", "xx");
    expect(storedLanguage(storage)).toBe("pt-BR");
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(storedLanguage(broken)).toBe("pt-BR");
    expect(() => {
      storeLanguage(broken, "en");
    }).not.toThrow();
    expect(storedLanguage(undefined)).toBe("pt-BR");
  });
});
