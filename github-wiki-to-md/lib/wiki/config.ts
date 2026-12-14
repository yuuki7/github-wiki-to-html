/**
 * The Wiki options, validated once: language codes in their site form.
 * @packageDocumentation
 */

import { type WikiLanguageDetector, normalizeLanguage } from "../language.ts";
import { WikiError } from "./errors.ts";

/** The build's settings. Every one is optional; the defaults are the site's own conventions. */
export interface WikiConfig {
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

/**
 * Validates the language settings once.
 * @param config - The caller's configuration.
 * @returns The normalized languages, unique, and the site language.
 */
export function resolveSettings(config: WikiConfig): {
  supported: string[];
  siteLanguage: string | null;
} {
  // A language that names nothing is an error, not a dropped entry.
  const supported = (config.supportedLanguages ?? []).map((code) => {
    const normalized = normalizeLanguage(code, null, config.supportedLanguages);
    if (normalized === null) {
      throw new WikiError(
        `supported languages entry ${JSON.stringify(code)} does not name a language`,
      );
    }
    return normalized;
  });
  let siteLanguage: string | null = null;
  if (config.siteLanguage) {
    siteLanguage = normalizeLanguage(config.siteLanguage, null, supported);
    if (siteLanguage === null) {
      throw new WikiError(
        `site language ${JSON.stringify(config.siteLanguage)} does not name a language`,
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
}
