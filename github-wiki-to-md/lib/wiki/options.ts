/**
 * The Wiki options, validated once: language codes in their site form.
 * @packageDocumentation
 */

import type { WikiLanguageDetector } from "../language.ts";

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

  /** The language detector, or null (the default) for none. */
  detectLanguage?: WikiLanguageDetector;

  /** The language to fall back to when no row or detector names one. */
  defaultLanguage?: string;
}
