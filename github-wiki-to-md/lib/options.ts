/**
 * The Wiki options. Language values are normalized once, when the wiki
 * opens: an unusable site language becomes "und" there, not at each use.
 * @packageDocumentation
 */

import path from "node:path";
import { WikiError } from "./errors.ts";
import { type WikiLanguageDetector, toLanguageDirectory } from "./language.ts";
import { getMetadataSlug, getSpecialPages } from "./special.ts";

/**
 * The build's settings. Every one is optional; the defaults are the
 * opt-in ones -- no metadata file, no site language, no detector -- and
 * the export stands on those alone.
 */
export interface WikiOptions {
  /**
   * The wiki's metadata file (META.md by convention, any `.md` name in
   * the wiki root), or null (the default) to read no metadata file.
   * Without one there are no labels: `unlisted` and `unpublished` live
   * in the table, so neither can take effect.
   */
  metaFile?: string | null;

  /**
   * Disregard the committed metadata file and derive the rows from git
   * history. The file is then an ordinary page in the export, and its
   * labels do not take effect; writing still rewrites it.
   */
  ignoreMeta?: boolean;

  /** The wiki HEAD of the previous build, for an incremental META sync. */
  prevHead?: string | null;

  /**
   * The site's default language: a special page's language, and the
   * fallback for a page nothing else names one for. An unusable value
   * becomes "und".
   */
  siteLanguage?: string | null;

  /**
   * The language detector, or null (the default) for none. It is asked
   * for a page no META row names a language for, before the site
   * language is fallen back to.
   */
  languageDetector?: WikiLanguageDetector | null;
}

/** The options as the wiki runs with them: settled once, at open. */
export interface WikiResolvedOptions {
  /** The metadata file's path, or null when none is used. */
  metaFile: string | null;

  /** The metadata file's page slug in the wiki root, when it sits there. */
  metaSlug: string | null;

  /** Whether the committed metadata file is disregarded. */
  ignoreMeta: boolean;

  /** The wiki HEAD of the previous build, for an incremental sync. */
  prevHead: string | null;

  /** Pages never emitted as articles. */
  specialPages: ReadonlySet<string>;

  /** The site's language, normalized; null for none. */
  siteLanguage: string | null;

  /** The language detector, when the caller supplied one. */
  languageDetector: WikiLanguageDetector | null;
}

/**
 * Settles the options against the wiki's root: the metadata file's name
 * and specialness, and the site language normalized to a directory name.
 */
export function resolveWikiOptions(repoPath: string, options: WikiOptions): WikiResolvedOptions {
  const ignoreMeta = options.ignoreMeta === true;
  const metaFile = options.metaFile ? path.resolve(options.metaFile) : null;
  if (metaFile !== null && !metaFile.endsWith(".md")) {
    throw new WikiError(`the metadata file must be a Markdown file: ${metaFile}`);
  }
  const metaSlug = getMetadataSlug(repoPath, metaFile);
  return {
    metaFile,
    metaSlug,
    ignoreMeta,
    prevHead: options.prevHead ?? null,
    specialPages: getSpecialPages(metaSlug, ignoreMeta),
    siteLanguage: toLanguageDirectory(options.siteLanguage),
    languageDetector: options.languageDetector ?? null,
  };
}
