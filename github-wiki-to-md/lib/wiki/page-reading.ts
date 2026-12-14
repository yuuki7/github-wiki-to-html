/**
 * Reading the wiki's pages: root entries, the generated page list, the
 * link index, the originals and their languages.
 * @packageDocumentation
 */

import path from "node:path";
import type { WikiGit } from "../git/index.ts";
import { type WikiLanguageDetector, normalizeLanguage } from "../language.ts";
import type { WikiMetaRow } from "../meta/index.ts";
import { isSafeSlug } from "../slugs.ts";
import { type WikiLinkIndex, buildLinkIndex, imageFileExtensions } from "../markdown/index.ts";

/** One original page: its file name in the wiki, and its own language. */
export interface WikiOriginalPage {
  /** The file name in the wiki. */
  page: string;

  /** The language the page is written in, when one is known. */
  language: string | null;
}

/**
 * A file name's slug.
 * @param page - A file name.
 * @returns The name without `.md` or any directory.
 */
export function getBasenameSlug(page: string): string {
  return path.basename(page, ".md");
}

const imageAssetExtensions = new Set(imageFileExtensions.map((extension) => `.${extension}`));

/**
 * Whether a root file name is an image asset.
 * @param name - The file name.
 * @returns True for a known image extension, either case.
 */
export function isImageAsset(name: string): boolean {
  return imageAssetExtensions.has(path.extname(name).toLowerCase());
}

/**
 * Root entries that may be pages or assets.
 * @param history - The repository.
 * @returns The entries, subtrees and dotfiles left out.
 */
export function getRootEntries(wikiGit: WikiGit) {
  return wikiGit.getRootEntries().filter((entry) => !entry.name().startsWith("."));
}

/**
 * The pages this build generates.
 * @param history - The repository.
 * @param ungeneratedPages - Pages never emitted as articles.
 * @returns Sorted root Markdown page names with safe slugs.
 */
export function collectPages(wikiGit: WikiGit, ungeneratedPages: ReadonlySet<string>): string[] {
  return getRootEntries(wikiGit)
    .map((entry) => entry.name())
    .filter((name) => name.endsWith(".md"))
    .filter((name) => isSafeSlug(getBasenameSlug(name)))
    .filter((name) => !ungeneratedPages.has(getBasenameSlug(name)))
    .sort();
}

/**
 * The wiki's link index.
 * @param history - The repository.
 * @returns Every root page name and image asset, for lenient link lookup.
 */
export function buildSourceLinkIndex(wikiGit: WikiGit): WikiLinkIndex {
  return buildLinkIndex(
    getRootEntries(wikiGit)
      .map((entry) => entry.name())
      .filter((name) => name.endsWith(".md"))
      .map(getBasenameSlug),
    getRootEntries(wikiGit)
      .map((entry) => entry.name())
      .filter(isImageAsset),
  );
}

/** The language fallbacks a caller may supply: a detector, and a default. */
export interface WikiLanguageSettings {
  /** The language detector, when the caller has one. */
  detect?: WikiLanguageDetector | null;

  /** The language to fall back to when nothing else names one. */
  default?: string | null;
}

/**
 * The effective language of a page.
 * @param history - The repository.
 * @param page - The page file name.
 * @param meta - The META rows.
 * @param supportedLanguages - The site's declared languages.
 * @param settings - The caller's detector and default, if any.
 * @returns The META language, a normalized detection, or null.
 */
export function getPageLanguage(
  wikiGit: WikiGit,
  page: string,
  recordedLanguage: string | undefined,
  supportedLanguages: readonly string[],
  { detect = null, default: defaultLanguage = null }: WikiLanguageSettings = {},
): string | null {
  // The META row is the wiki's record; a detector (the caller's) reads the
  // text when there is one; the default is the last resort, and none means
  // no language.
  const raw =
    recordedLanguage || (detect ? detect(wikiGit.getText(page)) : undefined) || defaultLanguage;
  if (!raw) {
    return null;
  }
  if (!raw.toLowerCase().startsWith("zh")) {
    return normalizeLanguage(raw, null, supportedLanguages);
  }
  // The script of Chinese is decided by the text, so only then is it read.
  return normalizeLanguage(raw, wikiGit.getText(page), supportedLanguages);
}

/**
 * The original pages of this build.
 * @param history - The repository.
 * @param pages - The generated page file names.
 * @param meta - The META rows.
 * @param supportedLanguages - The site's declared languages.
 * @param settings - The caller's detector and default, if any.
 * @returns The originals by slug, each with its language.
 */
export function getOriginalRecords(
  wikiGit: WikiGit,
  pages: readonly string[],
  meta: ReadonlyMap<string, WikiMetaRow>,
  supportedLanguages: readonly string[],
  settings: WikiLanguageSettings = {},
): Map<string, WikiOriginalPage> {
  const records = new Map<string, WikiOriginalPage>();
  for (const page of pages) {
    records.set(getBasenameSlug(page), {
      page,
      language: getPageLanguage(
        wikiGit,
        page,
        meta.get(getBasenameSlug(page))?.language,
        supportedLanguages,
        settings,
      ),
    });
  }
  return records;
}
