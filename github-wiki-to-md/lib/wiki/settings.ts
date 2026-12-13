/**
 * The Wiki options, validated once: language codes in their site form.
 * @packageDocumentation
 */

import { type WikiLanguageDetector, normalizeLanguage } from "../language.ts";
import { WikiError } from "./errors.ts";

/** The build's settings. Every one is optional; the defaults are the site's own conventions. */
export interface WikiOptions {
  /** Pages to skip as articles, in addition to the platform's special pages. */
  ungeneratedPages?: ReadonlySet<string>;
  unlistedPages?: ReadonlySet<string>;

  /** The wiki's META.md, or null (the default) to read no wiki metadata file. */
  metaPath?: string | null;
  ignoreMeta?: boolean;
  prevHead?: string | null;
  siteLanguage?: string | null;
  supportedLanguages?: readonly string[];

  /** The language detector, or null (the default) for none. */
  detectLanguage?: WikiLanguageDetector;

  /** The language to fall back to when no row or detector names one. */
  defaultLanguage?: string;
}

/** The validated language settings. */
export interface WikiSettings {
  /** The declared languages, normalized and unique. */
  supported: string[];

  /** The site's language, normalized, or null. */
  siteLanguage: string | null;
}

/**
 * Validates the language options of a wiki.
 * @param options - The build's settings.
 * @returns The normalized languages.
 */
export const resolveSettings = (options: WikiOptions): WikiSettings => {
  // A language that names nothing is an error, not a dropped entry.
  const supported = (options.supportedLanguages ?? []).map((code) => {
    const normalized = normalizeLanguage(code, null, options.supportedLanguages);
    if (normalized === null) {
      throw new WikiError(
        `supported languages entry ${JSON.stringify(code)} does not name a language`,
      );
    }
    return normalized;
  });
  let siteLanguage: string | null = null;
  if (options.siteLanguage) {
    siteLanguage = normalizeLanguage(options.siteLanguage, null, supported);
    if (siteLanguage === null) {
      throw new WikiError(
        `site language ${JSON.stringify(options.siteLanguage)} does not name a language`,
      );
    }
    if (supported.length > 0 && !supported.includes(siteLanguage)) {
      throw new WikiError(
        `site language ${JSON.stringify(siteLanguage)} is not a supported language`,
      );
    }
  }
  // Duplicates collapse: a language listed twice is one language.
  return { supported: [...new Set(supported)], siteLanguage };
};
