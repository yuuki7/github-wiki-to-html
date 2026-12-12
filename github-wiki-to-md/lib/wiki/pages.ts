import path from "node:path";
import type { History } from "../history.ts";
import { detectLanguage, normalizeLanguage } from "../language.ts";
import type { MetaRow } from "../meta.ts";
import { isSafeSlug } from "../slugs.ts";
import { type LinkIndex, buildLinkIndex, imageFileExtensions } from "../tags.ts";

/** One original page: its file name in the wiki, and its own language. */
export interface OriginalPage {
  page: string;
  language: string;
}

/** A root file name's slug: the name without its `.md` extension. */
export const basenameSlug = (page: string): string => path.basename(page, ".md");

const imageAssetExtensions = new Set(imageFileExtensions.map((extension) => `.${extension}`));

/** Whether a root file name is an image asset the wiki copies. */
export const isImageAsset = (name: string): boolean =>
  imageAssetExtensions.has(path.extname(name).toLowerCase());

/**
 * Root entries that can be pages or assets: subtrees are unsupported and
 * ignored, and dotfiles are never wiki pages or assets.
 */
export const rootEntries = (history: History) =>
  history.rootEntries().filter((entry) => !entry.name().startsWith("."));

/**
 * The pages this build generates, sorted: root Markdown pages that are not
 * ungenerated. An unsafe slug is silently not a page.
 */
export const collectPages = (history: History, ungeneratedPages: ReadonlySet<string>): string[] =>
  rootEntries(history)
    .map((entry) => entry.name())
    .filter((name) => name.endsWith(".md"))
    .filter((name) => isSafeSlug(basenameSlug(name)))
    .filter((name) => !ungeneratedPages.has(basenameSlug(name)))
    .sort();

/**
 * The wiki's link index for canonicalizing wikilink targets: every root
 * `.md` name, generated or not, and every root image asset.
 */
export const linkIndexOf = (history: History): LinkIndex =>
  buildLinkIndex(
    rootEntries(history)
      .map((entry) => entry.name())
      .filter((name) => name.endsWith(".md"))
      .map(basenameSlug),
    rootEntries(history)
      .map((entry) => entry.name())
      .filter(isImageAsset),
  );

/**
 * The effective language of a page: the META row's when it names one, a
 * detection result otherwise, always normalized (Chinese gains its script
 * variant from the body), and English as the fallback.
 */
export const pageLanguage = (
  history: History,
  page: string,
  meta: ReadonlyMap<string, MetaRow>,
  supportedLanguages: readonly string[],
): string => {
  const slug = basenameSlug(page);
  const text = history.textFor(page);
  const raw = meta.get(slug)?.language || detectLanguage(text);
  const normalized = raw.toLowerCase().startsWith("zh")
    ? normalizeLanguage(raw, text, supportedLanguages)
    : normalizeLanguage(raw, null, supportedLanguages);
  return normalized ?? "en";
};

/** The original pages of this build, by slug, each with its own language. */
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
