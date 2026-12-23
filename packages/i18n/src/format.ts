/** Metric display units; internal lengths remain in millimetres. */
export type LengthUnit = "mm" | "cm" | "m";

/** Formats a number independently of the interface language. */
export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

/** Converts millimetres to the explicitly selected display unit. */
export function formatLength(mm: number, locale: string, unit: LengthUnit): string {
  const units = {
    mm: { divisor: 1, intl: "millimeter" },
    cm: { divisor: 10, intl: "centimeter" },
    m: { divisor: 1000, intl: "meter" },
  } as const;
  return formatNumber(mm / units[unit].divisor, locale, {
    style: "unit",
    unit: units[unit].intl,
    unitDisplay: "short",
  });
}

/**
 * Unit system of drawn dimensions (M5B.15). Kept apart from the language (CLAUDE.md rule 6):
 * the language only picks the default, so a Brazilian office can still draw in metres in an
 * English interface once the setting exists.
 */
export type LengthSystem = "metric" | "imperial";

/** English interfaces default to feet and inches; the others to metres. */
export const defaultLengthSystem = (language: string): LengthSystem =>
  language === "en" || language.startsWith("en-") ? "imperial" : "metric";

const MM_PER_INCH = 25.4;

/**
 * Feet and inches to the nearest 1/8", as US drawings write them: 4250 mm is 13' 11 3/8".
 * The fraction is reduced (4/8 is 1/2) and dropped when zero.
 */
export function formatFeetInches(mm: number): string {
  const eighths = Math.round((Math.abs(mm) / MM_PER_INCH) * 8);
  const feet = Math.floor(eighths / 96);
  const inches = Math.floor((eighths % 96) / 8);
  let numerator = eighths % 8;
  let denominator = 8;
  while (numerator > 0 && numerator % 2 === 0) {
    numerator /= 2;
    denominator /= 2;
  }
  const fraction = numerator === 0 ? "" : ` ${String(numerator)}/${String(denominator)}`;
  return `${mm < 0 ? "-" : ""}${String(feet)}' ${String(inches)}${fraction}"`;
}

/**
 * A drawn dimension (M5B.15): metres with two decimals in the locale's decimal mark
 * ("4,25" in pt-BR), or feet and inches.
 */
export function formatDimension(mm: number, locale: string, system: LengthSystem): string {
  if (system === "imperial") return formatFeetInches(mm);
  return formatNumber(mm / 1000, locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Converts square millimetres to square metres for display. */
export function formatArea(mm2: number, locale: string): string {
  return `${formatNumber(mm2 / 1_000_000, locale)} m²`;
}
