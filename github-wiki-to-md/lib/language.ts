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
