/** Public API of @grafita/i18n. */
export const PACKAGE_NAME = "@grafita/i18n";

export { createI18n, isLanguage, LANGUAGES } from "./i18n.js";
export type { Language } from "./i18n.js";
export {
  defaultLengthSystem,
  formatArea,
  formatDimension,
  formatFeetInches,
  formatLength,
  formatNumber,
} from "./format.js";
export type { LengthSystem, LengthUnit } from "./format.js";
