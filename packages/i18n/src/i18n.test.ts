import { describe, expect, it } from "vitest";
import {
  createI18n,
  defaultLengthSystem,
  formatArea,
  formatDimension,
  formatFeetInches,
  formatLength,
  formatNumber,
} from "./index.js";
import ptBR from "./locales/pt-BR/common.json" with { type: "json" };
import en from "./locales/en/common.json" with { type: "json" };
import es from "./locales/es/common.json" with { type: "json" };
import ptBRContent from "./locales/pt-BR/content.json" with { type: "json" };
import enContent from "./locales/en/content.json" with { type: "json" };
import esContent from "./locales/es/content.json" with { type: "json" };

function keys(catalog: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(catalog).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? keys(value as Record<string, unknown>, path)
      : [path];
  });
}

function placeholders(catalog: Record<string, unknown>): Record<string, string[]> {
  return Object.fromEntries(
    keys(catalog).map((key) => {
      const value = key.split(".").reduce<unknown>((current, part) => {
        if (typeof current !== "object" || current === null) return undefined;
        return (current as Record<string, unknown>)[part];
      }, catalog);
      return [key, typeof value === "string" ? (value.match(/{{[^{}]+}}/g) ?? []).sort() : []];
    }),
  );
}

describe("i18n", () => {
  it("loads pt-BR by default and switches to the bundled English and Spanish catalogs", async () => {
    const i18n = createI18n();
    expect(i18n.t("command.undo")).toBe("Desfazer");
    await i18n.changeLanguage("en");
    expect(i18n.t("command.undo")).toBe("Undo");
    await i18n.changeLanguage("es");
    expect(i18n.t("command.undo")).toBe("Deshacer");
    expect(i18n.t("app.locale")).toBe("es");
  });

  it("falls back to pt-BR for a missing key without affecting other instances", () => {
    const i18n = createI18n({ language: "en" });
    const other = createI18n({ language: "en" });
    i18n.removeResourceBundle("en", "common");
    i18n.addResource("en", "common", "command.redo", "Redo");
    expect(i18n.t("command.undo")).toBe("Desfazer");
    expect(i18n.t("command.redo")).toBe("Redo");
    expect(other.t("command.undo")).toBe("Undo");
    expect(createI18n({ language: "en" }).t("command.undo")).toBe("Undo");
  });

  it("names the content library's entries in every language (M8)", () => {
    const i18n = createI18n();
    expect(i18n.t("content:monstera")).toBe("Costela-de-adão");
    expect(keys(ptBRContent).sort()).toEqual(keys(enContent).sort());
    expect(keys(ptBRContent).sort()).toEqual(keys(esContent).sort());
    expect(Object.values(esContent).every((name) => name.length > 0)).toBe(true);
  });

  it("keeps the catalog keys in sync", () => {
    expect(keys(ptBR).sort()).toEqual(keys(en).sort());
  });

  it("keeps the Spanish catalog keys and placeholders in sync", () => {
    expect(keys(es).sort()).toEqual(keys(ptBR).sort());
    expect(placeholders(es)).toEqual(placeholders(en));
  });
});

describe("drawn dimensions (M5B.15)", () => {
  it("writes metres with the locale's decimal mark, or feet and inches", () => {
    expect(formatDimension(4250, "pt-BR", "metric")).toBe("4,25");
    expect(formatDimension(17000, "es", "metric")).toBe("17,00");
    expect(formatDimension(4250, "en", "imperial")).toBe("13' 11 3/8\"");
    expect(formatFeetInches(304.8)).toBe("1' 0\"");
    expect(formatFeetInches(12.7)).toBe("0' 0 1/2\"");
    expect(formatFeetInches(-25.4)).toBe("-0' 1\"");
    expect(defaultLengthSystem("en")).toBe("imperial");
    expect(defaultLengthSystem("en-GB")).toBe("imperial");
    expect(defaultLengthSystem("pt-BR")).toBe("metric");
  });
});

describe("formatting", () => {
  it("formats numbers with caller-supplied options", () => {
    expect(formatNumber(1.5, "pt-BR", { minimumFractionDigits: 2 })).toBe("1,50");
    expect(formatNumber(1.5, "en")).toBe("1.5");
  });

  it.each([
    ["pt-BR", "1,5"],
    ["en", "1.5"],
  ])("converts lengths and areas for %s", (locale, decimal) => {
    expect(formatLength(1.5, locale, "mm")).toBe(`${decimal} mm`);
    expect(formatLength(15, locale, "cm")).toBe(`${decimal} cm`);
    expect(formatLength(1500, locale, "m")).toBe(`${decimal} m`);
    expect(formatArea(1_500_000, locale)).toBe(`${decimal} m²`);
  });
});
