/**
 * Reading the wiki's pages: root entries, the generated page list, the
 * link index, the originals and their languages.
 * @packageDocumentation
 */

import path from "node:path";
import type { History } from "../git/index.ts";
import { detectLanguage, normalizeLanguage } from "../language.ts";
import type { MetaRow } from "../meta/index.ts";
import { isSafeSlug } from "../slugs.ts";
import { type LinkIndex, buildLinkIndex, imageFileExtensions } from "../markdown/index.ts";

/** One page of the wiki, as a reader sees it. */
export interface Page {
  /** Its slug: the file name without `.md`. */
  slug: string;

  /** Its file name, `.md` included. */
  name: string;

  /** The language its text is in. */
  language: string;

  /** Its text as GFM, internal links routed for its language. */
  toMarkdown(): string;
}

/** One original page: its file name in the wiki, and its own language. */
export interface OriginalPage {
  /** The file name in the wiki. */
  page: string;

  /** The language the page is written in. */
  language: string;
}

/**
 * A file name's slug.
 * @param page - A file name.
 * @returns The name without `.md` or any directory.
 */
export const basenameSlug = (page: string): string => path.basename(page, ".md");

const imageAssetExtensions = new Set(imageFileExtensions.map((extension) => `.${extension}`));

/**
 * Whether a root file name is an image asset.
 * @param name - The file name.
 * @returns True for a known image extension, either case.
 */
export const isImageAsset = (name: string): boolean =>
  imageAssetExtensions.has(path.extname(name).toLowerCase());

/**
 * Root entries that may be pages or assets.
 * @param history - The repository.
 * @returns The entries, subtrees and dotfiles left out.
 */
export const getRootEntries = (history: History) =>
  history.getRootEntries().filter((entry) => !entry.name().startsWith("."));

/**
 * The pages this build generates.
 * @param history - The repository.
 * @param ungeneratedPages - Pages never emitted as articles.
 * @returns Sorted root Markdown page names with safe slugs.
 */
export const collectPages = (history: History, ungeneratedPages: ReadonlySet<string>): string[] =>
  getRootEntries(history)
    .map((entry) => entry.name())
    .filter((name) => name.endsWith(".md"))
    .filter((name) => isSafeSlug(basenameSlug(name)))
    .filter((name) => !ungeneratedPages.has(basenameSlug(name)))
    .sort();

/**
 * The wiki's link index.
 * @param history - The repository.
 * @returns Every root page name and image asset, for lenient link lookup.
 */
export const linkIndexOf = (history: History): LinkIndex =>
  buildLinkIndex(
    getRootEntries(history)
      .map((entry) => entry.name())
      .filter((name) => name.endsWith(".md"))
      .map(basenameSlug),
    getRootEntries(history)
      .map((entry) => entry.name())
      .filter(isImageAsset),
  );

/**
 * The effective language of a page.
 * @param history - The repository.
 * @param page - The page file name.
 * @param meta - The META rows.
 * @param supportedLanguages - The site's declared languages.
 * @returns The META language, or a normalized detection, English by default.
 */
export const pageLanguage = (
  history: History,
  page: string,
  meta: ReadonlyMap<string, MetaRow>,
  supportedLanguages: readonly string[],
): string => {
  const slug = basenameSlug(page);
  const text = history.getText(page);
  const raw = meta.get(slug)?.language || detectLanguage(text);
  const normalized = raw.toLowerCase().startsWith("zh")
    ? normalizeLanguage(raw, text, supportedLanguages)
    : normalizeLanguage(raw, null, supportedLanguages);
  return normalized ?? "en";
};

/**
 * The original pages of this build.
 * @param history - The repository.
 * @param pages - The generated page file names.
 * @param meta - The META rows.
 * @param supportedLanguages - The site's declared languages.
 * @returns The originals by slug, each with its language.
 */
export const originalRecords = (
  history: History,
  pages: readonly string[],
  meta: ReadonlyMap<string, MetaRow>,
  supportedLanguages: readonly string[],
): Map<string, OriginalPage> => {
  const records = new Map<string, OriginalPage>();
  for (const page of pages) {
    records.set(basenameSlug(page), {
      page,
      language: pageLanguage(history, page, meta, supportedLanguages),
    });
  }
  return records;
};
