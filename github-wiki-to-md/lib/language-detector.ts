/**
 * The placeholder language detector: writing systems only, until an
 * LLM-backed one replaces it. It is the CLI's choice, not the module's
 * contract -- the module takes any detector the caller supplies -- but
 * it lives here so the heuristic itself is tested.
 * @packageDocumentation
 */

/**
 * A text's language by its writing system, in a fixed order: kana is
 * Japanese, hangul Korean, Arabic script Arabic, han Chinese, and
 * anything else English. Kanji alone therefore reads as Chinese: kana
 * is what makes a text Japanese to this heuristic.
 * @param text - The page's text.
 * @returns The language code.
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
