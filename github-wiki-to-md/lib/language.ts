/**
 * The language detector contract: a text in, a language code out. Interpreting the code (region
 * variants, Chinese script, the supported set) is the application's, not the module's.
 * @packageDocumentation
 */

/** Names a text's language code. A placeholder today, for a local or cloud LLM later. */
export type WikiLanguageDetector = (text: string) => string;

/**
 * The placeholder language detector: writing systems only.
 * @param text - A page body.
 * @returns An ISO 639 code, `en` when nothing matches.
 */
export function detectLanguage(text: string): string {
  if (/[\u3040-\u30ff]/u.test(text)) {
    return "ja";
  }
  if (/[\uac00-\ud7af]/u.test(text)) {
    return "ko";
  }
  if (/[\u0600-\u06ff]/u.test(text)) {
    return "ar";
  }
  if (/[\u4e00-\u9fff]/u.test(text)) {
    return "zh";
  }
  return "en";
}

/** The language a value falls back to when it cannot name a directory. */
export const undeterminedLanguage = "und";

/**
 * The format of a language directory name: alphanumeric subtags joined by
 * hyphens. It admits editors' own codes (`Kansai`, `ja-x-custom`) and excludes
 * everything unsafe as a path segment (no separators, dots or spaces).
 */
const languageNamePattern = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u;
const maxLanguageNameLength = 64;

/**
 * A language value as a directory name, or `und`: the format is the allowlist,
 * so an unsafe value can never reach a path. The value itself is reported, not
 * rewritten at its source.
 * @param language - The language as recorded or detected; null or empty for none.
 * @returns The language, `und` if it does not fit the format, or null for none.
 */
export function toLanguageDirectory(language: string | null | undefined): string | null {
  if (!language) {
    return null;
  }
  if (language.length <= maxLanguageNameLength && languageNamePattern.test(language)) {
    return language;
  }

  // Public editors write these; the build goes on, and the value is reported.
  console.warn(
    `language ${JSON.stringify(language)} is not a usable language directory name; using "${undeterminedLanguage}"`,
  );
  return undeterminedLanguage;
}
