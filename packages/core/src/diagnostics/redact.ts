/**
 * Redaction for logs and error reports (SEC-25, CLAUDE.md security): absolute paths, e-mail
 * addresses and URLs with credentials never reach a log line. Project content is never logged
 * in the first place; this is the safety net for what slips through (exception messages).
 */

export const MAX_LOG_TEXT = 500;

const RULES: readonly (readonly [RegExp, string])[] = [
  // URLs with user:password@ (any scheme).
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@[^\s]+/gi, "<url>"],
  // file:// URLs.
  [/\bfile:\/\/[^\s'"`)]+/gi, "<path>"],
  // Windows drive and UNC paths, with either separator.
  [/\b[a-z]:[\\/][^\s'"`<>|?*):]*/gi, "<path>"],
  [/\\\\[^\s\\'"`]+\\[^\s'"`):]*/g, "<path>"],
  // POSIX absolute paths with at least two segments (/home/x, /Users/x, /tmp/x ...).
  [/(?<![\w.:/])\/(?:[^\s/'"`:)]+\/)+[^\s'"`:)]*/g, "<path>"],
  // E-mail addresses.
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "<email>"],
];

export const redact = (text: string): string => {
  let result = text;
  for (const [pattern, replacement] of RULES) result = result.replace(pattern, replacement);
  return result.length > MAX_LOG_TEXT ? `${result.slice(0, MAX_LOG_TEXT)}…` : result;
};
