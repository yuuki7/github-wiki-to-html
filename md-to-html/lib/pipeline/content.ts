import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { isLanguageCode } from "../i18n/language.ts";
import { missingVersions } from "../i18n/missing-versions.ts";
import { parsePageData } from "../pages/page-schema.ts";
import type { PageEntry, SiteConfig } from "../types.ts";

// The content layer: the site's pages are the files under data/md/,
// one per page per language, each a GFM document with YAML
// front matter. This module reads them once, validates every
// file's front matter, and hands the entries to the pages.
// Rendering an entry is lib/render-entry.ts, apart from this
// layer, so that reading the entries pulls in no renderer.

export const mdDir = path.join(process.cwd(), "data", "md");

// A date as the front matter carries it. Dates take one form
// in this project — ISO 8601, UTC, second precision — and the
// schema accepts nothing else: a string in any other form, and
// a YAML date with fractional seconds, fail the build here,
// naming the file, instead of being rewritten into form or
// crashing a presenter later. A YAML date arrives as a Date
// and is written in the same form, as a Temporal Instant at
// second precision. The fractional-second check comes first:
// the Instant's string form would silently truncate them.
let entriesCache: PageEntry[] | null = null;

// Every content file under a directory, validated, in path
// order. The directory is a parameter so that tests read a
// fixture corpus of their own instead of the generated one:
// the generated data/md/ exists only after a build, and no
// test may depend on a build having happened.
export const readEntries = (dir: string): PageEntry[] => {
  const files: string[] = [];
  const walk = (current: string): void => {
    for (const name of fs.readdirSync(current).sort()) {
      const full = path.join(current, name);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
      } else if (name.endsWith(".md")) {
        files.push(full);
      }
    }
  };
  walk(dir);

  return files.map((full) => {
    const filePath = path.relative(dir, full);
    const { data, content } = matter(fs.readFileSync(full, "utf8"));
    const parsed = parsePageData(data, filePath);
    return {
      id: filePath.replace(/\.md$/u, ""),
      filePath,
      data: parsed,
      body: content,
    };
  });
};

// The site's own entries, read once from data/md/.
export const getEntries = (): PageEntry[] => {
  if (entriesCache) {
    return entriesCache;
  }
  entriesCache = readEntries(mdDir);
  return entriesCache;
};

// Refuse to build while any page lacks a version in some
// language; missingVersions in i18n.ts states the rule.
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
