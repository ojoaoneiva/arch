/**
 * The interface language as views and sheets need it (M3): decimal marks, room areas, the
 * words drawn on plans and the title-block date. Views stay free of i18n (rule 6).
 */
import { defaultLengthSystem, formatDimension, formatNumber } from "@grafita/i18n";
import type { ViewFormat } from "@grafita/views";
import type { Translate } from "../i18n/i18n-context.tsx";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-22" as the locale prints it (22/12/2026); anything else stays as written. */
export const localDate = (iso: string, locale: string): string =>
  ISO_DATE.test(iso)
    ? new Intl.DateTimeFormat(locale, { timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`))
    : iso;

export const viewFormat = (t: Translate): ViewFormat => {
  const locale = t("app.locale");
  const decimal = (value: number, digits: number): string =>
    formatNumber(value, locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return {
    decimal,
    area: (squareMetres) => t("units.squareMetres", { value: decimal(squareMetres, 2) }),
    text: (key) => t(key),
    date: (iso) => localDate(iso, locale),
    length: (mm) => formatDimension(mm, locale, defaultLengthSystem(locale)),
  };
};
