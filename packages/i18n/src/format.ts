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

/** Converts square millimetres to square metres for display. */
export function formatArea(mm2: number, locale: string): string {
  return `${formatNumber(mm2 / 1_000_000, locale)} m²`;
}
