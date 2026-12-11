import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { walkFiles } from "../platform/files.ts";
import { isLanguageCode } from "../i18n/language.ts";
import { missingVersions } from "../i18n/missing-versions.ts";
import { parsePageData } from "../../lib/github-wiki/schema.ts";
import type { ArticleData, PageData } from "../../lib/github-wiki/schema.ts";
import type { SiteConfig } from "../site-config.ts";

// One entry of the pages collection: a content file, its
// validated front matter, and its Markdown body.
export interface PageEntry {
  // The file's path under data/md/, language directory included,
  // without the extension: "en/Bear-arithmetic". The same page
  // exists once per language, so ids must come from the file
  // path, or the versions would collapse into one.
  id: string;
  filePath: string;
  data: PageData;
  body: string;
}

// The article form of an entry, for the places that work with
// articles only.
export type ArticleEntry = PageEntry & { data: ArticleData };

// The content layer: the site's pages are the files under data/md/,
// one per page per language, each a GFM document with YAML
// front matter. This module reads them once, validates every
// file's front matter, and hands the entries to the pages.
// Rendering an entry is src/pipeline/render-entry.ts, apart from this
// layer, so that reading the entries pulls in no renderer.

export const mdDir = path.join(process.cwd(), "data", "md");

let entriesCache: PageEntry[] | null = null;

// Every content file under a directory, validated, in path
// order. The directory is a parameter so that tests read a
// fixture corpus of their own instead of the generated one:
// the generated data/md/ exists only after a build, and no
// test may depend on a build having happened.
export const readEntries = (dir: string): PageEntry[] =>
  walkFiles(dir)
    .filter((full) => full.endsWith(".md"))
    .map((full) => {
      const filePath = path.relative(dir, full);
      const { data, content } = matter(fs.readFileSync(full, "utf8"));
      return {
        id: filePath.replace(/\.md$/u, ""),
        filePath,
        data: parsePageData(data, filePath),
        body: content,
      };
    });

// The site's own entries, read once from data/md/.
export const getEntries = (): PageEntry[] => {
  if (entriesCache) {
    return entriesCache;
  }
  entriesCache = readEntries(mdDir);
  return entriesCache;
};

// Refuse to build while any page lacks a version in some
// language; missingVersions in i18n/missing-versions.ts states the rule.
export const assertComplete = (entries: PageEntry[], config: SiteConfig): void => {
  // Language values reach the content from the wiki's
  // META.md, which any editor can rewrite by hand, so they
  // cannot be held to the site's declared languages — an
  // original may be written in any language. A value that is
  // not a language code at all is still worth naming: it is
  // almost certainly a mistake in META.md. Warn, do not fail:
  // one editor's typo must not stop the whole build.
  for (const entry of entries) {
    if (entry.data.kind === "article" || entry.data.kind === "special") {
      if (entry.data.language && !isLanguageCode(entry.data.language)) {
        console.warn(
          `${entry.filePath}: language ${entry.data.language} is not an ISO language code`,
        );
      }
      if (
        entry.data.kind === "article" &&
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

// A special page (Home, _Footer, and the like) in the given
// language, falling back to the fallback language's version
// when the page has not been translated into the given one.
export const specialPage = (
  entries: PageEntry[],
  slug: string,
  language: string,
  fallbackLanguage: string,
): PageEntry | undefined =>
  entries.find(
    (entry) =>
      entry.data.kind === "special" && entry.data.slug === slug && entry.data.language === language,
  ) ??
  entries.find(
    (entry) =>
      entry.data.kind === "special" &&
      entry.data.slug === slug &&
      entry.data.language === fallbackLanguage,
  );
