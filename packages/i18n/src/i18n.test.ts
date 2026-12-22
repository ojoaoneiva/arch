import { describe, expect, it } from "vitest";
import { createI18n, formatArea, formatLength, formatNumber } from "./index.js";
import ptBR from "./locales/pt-BR/common.json" with { type: "json" };
import en from "./locales/en/common.json" with { type: "json" };

function keys(catalog: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(catalog).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? keys(value as Record<string, unknown>, path)
      : [path];
  });
}

describe("i18n", () => {
  it("loads pt-BR by default and switches to the bundled English catalog", async () => {
    const i18n = createI18n();
    expect(i18n.t("command.undo")).toBe("Desfazer");
    await i18n.changeLanguage("en");
    expect(i18n.t("command.undo")).toBe("Undo");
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

  it("keeps the catalog keys in sync", () => {
    expect(keys(ptBR).sort()).toEqual(keys(en).sort());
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
