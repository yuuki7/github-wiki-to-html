// Content layer: pages are data/md/ files, one per page per language, GFM
// with YAML front matter, validated on read. Rendering lives apart, so
// reading entries pulls in no renderer.

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { walkFiles } from "../platform/files.ts";
import { interpretLanguage, isLanguageCode } from "../i18n/language.ts";
import { missingVersions } from "../i18n/missing-versions.ts";
import { parsePageData } from "@wikinder/github-wiki/schema";
import type { WikiArticleData, WikiPageData } from "@wikinder/github-wiki/schema";
import {
  defaultLanguage,
  siteConfig,
  supportedLanguages,
  type SiteConfig,
} from "../site-config.ts";
import { readTranslations } from "./translations.ts";

// Front matter as the site reads it: an article's language is always
// present (a missing one is the site's language, filled on read).
export type ArticleData = Omit<WikiArticleData, "language"> & { language: string };
type RedirectData = Extract<WikiPageData, { type: "redirect" }>;
export type SpecialData = Extract<WikiPageData, { type: "special" }>;
export type PageData = ArticleData | RedirectData | SpecialData;

export interface PageEntry {
  // Path under data/md/ without extension, language included, so language
  // versions keep distinct ids.
  id: string;
  // The entry's file: under data/md/ for an original, under
  // data/md-translations/ for a translation.
  filePath: string;
  // Directory under data/md/ holding the entry's images, named by
  // relative reference: beside an original, and a translation's
  // original's, where the converter copied the assets.
  assetDir: string;
  data: PageData;
  body: string;
}

export type ArticleEntry = PageEntry & { data: ArticleData };
// The data directory is the workspace's (data/ at the root), passed by the
// build as DATA_DIR; a plain run falls back to the command's directory. No
// unit test reads it -- they build their fixtures.
const dataDir = process.env["DATA_DIR"] ?? path.join(process.cwd(), "data");
export const mdDir = path.join(dataDir, "md");
const mdTranslationsDir = path.join(dataDir, "md-translations");

let entriesCache: PageEntry[] | null = null;

// Front matter as the site reads it, the one place a code is interpreted
// and a missing article language filled with the site's language. A
// languageless special stays languageless: no language's original.
const normalizePageData = (data: WikiPageData, body: string, config: SiteConfig): PageData => {
  const interpret = (code: string, text?: string): string =>
    interpretLanguage(code, config.supportedLanguages, text);
  if (data.type === "article") {
    return {
      ...data,
      language: interpret(data.language ?? config.defaultLanguage, body),
      ...(data.original_language === undefined
        ? {}
        : { original_language: interpret(data.original_language) }),
    };
  }
  if (data.type === "special") {
    return data.language === undefined
      ? data
      : { ...data, language: interpret(data.language, body) };
  }
  return data.language === "" ? data : { ...data, language: interpret(data.language) };
};

// Every .md file under a directory, validated, in path order. The
// directory is a parameter so tests use fixtures, not generated content.
export const readEntries = (dir: string, config: SiteConfig = siteConfig): PageEntry[] =>
  walkFiles(dir)
    .filter((full) => full.endsWith(".md"))
    .map((full) => {
      const filePath = path.relative(dir, full);
      const { data, content } = matter(fs.readFileSync(full, "utf8"));

      // An article with no language recorded is in the site's language;
      // filled here so validation and every reader see it present.
      const raw: Record<string, unknown> =
        data !== null && typeof data === "object" ? { ...data } : {};
      if (raw["type"] === "article" && !raw["language"]) {
        raw["language"] = config.defaultLanguage;
      }
      return {
        id: filePath.replace(/\.md$/u, ""),
        filePath,
        assetDir: path.dirname(filePath),
        data: normalizePageData(parsePageData(raw, filePath), content, config),
        body: content,
      };
    });

// The site's entries, read once and cached for the process.
// The wiki's originals, then the agent-written translations of them: one
// collection, so every reader (routes, pages, the sitemap) sees every version.
export const getEntries = (): PageEntry[] => {
  if (entriesCache) {
    return entriesCache;
  }
  const originals = readEntries(mdDir);
  entriesCache = [
    ...originals,
    ...readTranslations(mdTranslationsDir, originals, supportedLanguages, defaultLanguage),
  ];
  return entriesCache;
};

// Warn on implausible language codes; refuse to build with missing
// versions.
export const assertComplete = (entries: PageEntry[], config: SiteConfig): void => {
  // Codes come from editor-written metadata, so any language Intl can name
  // passes, not only the site's set; a non-code warns, never fails.
  for (const entry of entries) {
    if (entry.data.type === "article" || entry.data.type === "special") {
      if (entry.data.language && !isLanguageCode(entry.data.language)) {
        console.warn(
          `${entry.filePath}: language ${entry.data.language} is not an ISO language code`,
        );
      }
      if (
        entry.data.type === "article" &&
        entry.data.original_language &&
        !isLanguageCode(entry.data.original_language)
      ) {
        console.warn(
          `${entry.filePath}: original language ${entry.data.original_language} is not an ISO language code`,
        );
      }
    }
  }
  const missing = missingVersions(entries, config);
  if (missing.length > 0) {
    throw new Error(`missing translations: ${missing.join(", ")}`);
  }
};

// A special page (Home, _Footer, and the like) in the given language,
// else the fallback language's; undefined when neither exists. An
// unpublished special is absent, as an unpublished article is unserved.
export const specialPage = (
  entries: PageEntry[],
  slug: string,
  language: string,
  fallbackLanguage: string,
): PageEntry | undefined => {
  const inLanguage = (wanted: string): PageEntry | undefined =>
    entries.find(
      (entry) =>
        entry.data.type === "special" &&
        entry.data.slug === slug &&
        entry.data.language === wanted &&
        entry.data.label !== "unpublished",
    );
  return inLanguage(language) ?? inLanguage(fallbackLanguage);
};
